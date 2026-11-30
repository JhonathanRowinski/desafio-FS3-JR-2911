import csv
import json
import re
import unicodedata

from dataclasses import asdict, dataclass
from datetime import datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any


# ----------------------------------------------------------------------
# DTOs
# ----------------------------------------------------------------------

@dataclass
class ClienteDTO:
    id: int
    nome: str
    cpf: str


@dataclass
class ProcessoDTO:
    id: int
    numero_cnj: str
    tribunal_sigla: str
    classe: str | None


@dataclass
class TransactionDTO:
    legado_id: int
    processo_id: int
    cliente_id: int
    valor_bruto_centavos: int | None
    desagio_percentual: str | None
    status: str
    data_compra: str | None


@dataclass
class RegistroRejeitadoDTO:
    linha: int
    legado_id: str | None
    motivo: str


@dataclass
class RejeitadosDTO:
    clientes: list[RegistroRejeitadoDTO]
    processos: list[RegistroRejeitadoDTO]
    negocios: list[RegistroRejeitadoDTO]


@dataclass
class SaidaDTO:
    clientes: list[ClienteDTO]
    processos: list[ProcessoDTO]
    negocios: list[TransactionDTO]
    rejeitados: RejeitadosDTO


# ----------------------------------------------------------------------
# Migration configuration
# ----------------------------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
INPUT_FILE = BASE_DIR.parent / "legado.csv"
OUTPUT_DIR = BASE_DIR / "saida"

COURT_ALIASES = {
    "TJSP": "TJSP",
    "TRIBUNALDEJUSTICADESAOPAULO": "TJSP",
    "TJRJ": "TJRJ",
    "TRIBUNALDEJUSTICADORIODEJANEIRO": "TJRJ",
    "TJMG": "TJMG",
    "TRIBUNALDEJUSTICADEMINASGERAIS": "TJMG",
    "TJMS": "TJMS",
    "TRIBUNALDEJUSTICADOMATOGROSSODOSUL": "TJMS",
    "TJPR": "TJPR",
    "TRIBUNALDEJUSTICADOPARANA": "TJPR",
    "TRF3": "TRF3",
    "TRIBUNALREGIONALFEDERALDA3REGIAO": "TRF3",
    "TRT2": "TRT2",
    "TRIBUNALREGIONALDOTRABALHODA2REGIAO": "TRT2",
}

COURT_CODES = {
    "TJSP": "826",
    "TJRJ": "819",
    "TJMG": "813",
    "TJMS": "812",
    "TJPR": "816",
    "TRF3": "403",
    "TRT2": "502",
}

STATUS_ALIASES = {
    "EMANDAMENTO": "EM_ANDAMENTO",
    "CONCLUIDO": "CONCLUIDO",
    "CONCLUIDA": "CONCLUIDO",
    "CANCELADO": "CANCELADO",
    "CANCELADA": "CANCELADO",
    "PERDIDO": "PERDIDO",
    "PERDIDA": "PERDIDO",
    "CANCELADAAPOSASSINATURA": "CANCELADO",
}


# ----------------------------------------------------------------------
# General data formatting
# ----------------------------------------------------------------------

def remove_accents(value: str) -> str:
    """
    Removes accents from a string.
    ----------------------------------------------------------------------
    Remove os acentos de uma string.
    """
    formatted = unicodedata.normalize("NFD", value)

    return "".join(
        character
        for character in formatted
        if unicodedata.category(character) != "Mn"
    )


def format_spaces(value: Any) -> str:
    """
    Removes leading, trailing and repeated whitespace.
    ----------------------------------------------------------------------
    Remove espaços no início, no fim e espaços repetidos.
    """
    return " ".join(str(value or "").split())


def format_key(value: Any) -> str:
    """
    Creates an uppercase alphanumeric key without accents or punctuation.
    ----------------------------------------------------------------------
    Cria uma chave alfanumérica em maiúsculas, sem acentos ou pontuação.
    """
    formatted = remove_accents(format_spaces(value)).upper()

    return re.sub(r"[^A-Z0-9]", "", formatted)


def format_digits(value: Any) -> str:
    """
    Keeps only numeric characters.
    ----------------------------------------------------------------------
    Mantém somente os caracteres numéricos.
    """
    return re.sub(r"\D", "", str(value or ""))


def format_name(value: Any) -> str:
    """
    Formats a customer name for storage.
    ----------------------------------------------------------------------
    Formata o nome do cliente para armazenamento.
    """
    return format_spaces(value).upper()


# ----------------------------------------------------------------------
# CPF validation
# ----------------------------------------------------------------------

def is_valid_cpf(value: Any) -> bool:
    """
    Validates the CPF length and its two verification digits.
    ----------------------------------------------------------------------
    Valida o tamanho do CPF e seus dois dígitos verificadores.
    """
    cpf = format_digits(value)

    if len(cpf) != 11 or len(set(cpf)) == 1:
        return False

    digits = [int(digit) for digit in cpf]

    first_sum = sum(
        digits[index] * (10 - index)
        for index in range(9)
    )

    first_digit = (first_sum * 10) % 11
    first_digit = 0 if first_digit == 10 else first_digit

    second_sum = sum(
        digits[index] * (11 - index)
        for index in range(10)
    )

    second_digit = (second_sum * 10) % 11
    second_digit = 0 if second_digit == 10 else second_digit

    return digits[9] == first_digit and digits[10] == second_digit


# ----------------------------------------------------------------------
# CNJ validation
# ----------------------------------------------------------------------

def validate_cnj(value: Any) -> bool:
    """
    Validates the CNJ number format and verification digits.
    ----------------------------------------------------------------------
    Valida o formato do número CNJ e seus dígitos verificadores.
    """
    cnj = format_digits(value)

    if len(cnj) != 20:
        return False

    sequence = cnj[0:7]
    year = cnj[9:13]
    branch = cnj[13:14]
    court = cnj[14:16]
    origin = cnj[16:20]

    base_number = int(
        sequence + year + branch + court + origin + "00"
    )

    expected_digit = 98 - (base_number % 97)

    return cnj[7:9] == f"{expected_digit:02d}"


def get_cnj_court(value: Any) -> str | None:
    """
    Extracts the branch and court code from a CNJ number.
    ----------------------------------------------------------------------
    Extrai o código do ramo e do tribunal de um número CNJ.
    """
    cnj = format_digits(value)

    if len(cnj) != 20:
        return None

    return cnj[13:16]


def parse_court(value: Any) -> str | None:
    """
    Resolves an explicitly supported court alias.
    ----------------------------------------------------------------------
    Identifica um tribunal por meio de um alias explicitamente aceito.
    """
    return COURT_ALIASES.get(format_key(value))


# ----------------------------------------------------------------------
# Process class and status
# ----------------------------------------------------------------------

def parse_process_class(value: Any) -> str | None:
    """
    Formats the process class and converts empty values to None.
    ----------------------------------------------------------------------
    Formata a classe processual e converte valores vazios para None.
    """
    process_class = format_spaces(value)

    if not process_class:
        return None

    if format_key(process_class) == "NAOSEAPLICA":
        return None

    return process_class


def parse_status(value: Any) -> str | None:
    """
    Resolves a supported legacy status.
    ----------------------------------------------------------------------
    Identifica um status legado aceito.
    """
    return STATUS_ALIASES.get(format_key(value))


# ----------------------------------------------------------------------
# Percentage and monetary parsing
# ----------------------------------------------------------------------

def parse_percentage(value):
    """Parses a percentage value into Decimal.
    ---
    Converte um valor percentual para Decimal.
    """
    raw_value = format_spaces(value)

    if not raw_value:
        return None

    # Reject multiple percentage symbols.
    if raw_value.count("%") > 1:
        return None

    # Remove a single percentage symbol at the end.
    if "%" in raw_value:
        if not raw_value.endswith("%"):
            return None

        raw_value = raw_value[:-1].strip()

    # Replace the decimal separator.
    formatted = raw_value.replace(",", ".")

    if not re.fullmatch(r"[+-]?\d+(?:\.\d+)?", formatted):
        return None

    try:
        percentage = Decimal(formatted)
    except InvalidOperation:
        return None

    if percentage < 0 or percentage > 100:
        return None

    return percentage.quantize(Decimal("0.01"))


def parse_money_to_cents(value: Any) -> int | None:
    """
    Converts supported monetary formats into integer cents.
    ----------------------------------------------------------------------
    Converte formatos monetários aceitos para centavos inteiros.
    """
    raw_value = format_spaces(value)

    if not raw_value:
        return None

    # Remove the optional currency prefix, rejecting misplaced occurrences.
    # Remove o prefixo monetário opcional, rejeitando ocorrências fora de posição.
    if "R$" in raw_value.upper():
        if not re.match(r"^R\$\s*", raw_value, re.IGNORECASE):
            return None

        raw_value = re.sub(r"^R\$\s*", "", raw_value, count=1, flags=re.IGNORECASE)

    # Accept only digits and supported numeric separators.
    # Aceita apenas dígitos e separadores numéricos permitidos.
    if not re.fullmatch(r"\d[\d.,]*", raw_value):
        return None

    # Reject values containing multiple decimal commas.
    # Rejeita valores que contenham mais de uma vírgula.
    if raw_value.count(",") > 1:
        return None

    # Ensure comma-separated decimal values have one or two decimal places.
    # Garante que valores com vírgula tenham uma ou duas casas decimais.
    if "," in raw_value and not 1 <= len(raw_value.split(",")[-1]) <= 2:
        return None

    # Split the value into numeric groups using dots and commas.
    # Divide o valor em grupos numéricos utilizando pontos e vírgulas.
    groups = re.split(r"[.,]", raw_value)

    # Convert values without separators directly into cents.
    # Converte diretamente para centavos os valores sem separadores.
    if len(groups) == 1:
        return int(groups[0]) * 100

    # Ensure the first group has at most three digits when followed by thousand groups.
    # Garante que o primeiro grupo tenha no máximo três dígitos quando seguido por grupos de milhar.
    if len(groups[0]) > 3 and not (len(groups) == 2 and len(groups[-1]) in (1, 2)):
        return None

    # Ensure intermediate groups follow the thousand separator format.
    # Garante que os grupos intermediários sigam o formato de milhar.
    if any(len(group) != 3 for group in groups[1:-1]):
        return None

    # Identify the decimal portion based on the last group's length.
    # Identifica a parte decimal com base no tamanho do último grupo.
    decimal_part = ""

    if len(groups[-1]) in (1, 2):
        decimal_part = groups.pop()

    elif len(groups[-1]) != 3:
        return None

    # Join the remaining groups to reconstruct the integer portion.
    # Junta os grupos restantes para reconstruir a parte inteira.
    integer_digits = "".join(groups)

    # Convert the integer and decimal portions into integer cents.
    # Converte as partes inteira e decimal para centavos inteiros.
    return int(integer_digits) * 100 + int(decimal_part.ljust(2, "0") or "0")


# ----------------------------------------------------------------------
# Date parsing
# ----------------------------------------------------------------------

def parse_purchase_date(value: Any) -> str | None:
    """
    Converts supported legacy date formats into ISO format.
    ----------------------------------------------------------------------
    Converte os formatos de data aceitos pelo legado para o formato ISO.
    """
    raw_value = format_spaces(value)

    if not raw_value or raw_value == "0000-00-00":
        return None

    date_formats = (
        "%d/%m/%Y",
        "%Y-%m-%d",
        "%Y-%m-%d %H:%M:%S",
        "%d/%m/%Y %H:%M:%S",
    )

    for date_format in date_formats:
        try:
            parsed_date = datetime.strptime(raw_value, date_format)
            return parsed_date.strftime("%Y-%m-%d")
        except ValueError:
            continue

    return None


# ----------------------------------------------------------------------
# CSV and JSON operations
# ----------------------------------------------------------------------

def read_legacy_rows() -> list[dict[str, Any]]:
    """
    Reads the legacy CSV and preserves its original row numbers.
    ----------------------------------------------------------------------
    Lê o CSV legado e preserva os números das linhas originais.
    """
    with INPUT_FILE.open(
        "r",
        encoding="utf-8-sig",
        newline="",
    ) as file:
        return [
            {"_row_number": index, **row}
            for index, row in enumerate(
                csv.DictReader(file),
                start=2,
            )
        ]


def write_json(
    filename: str,
    data: Any,
    directory: Path | None = None,
) -> None:
    """
    Writes structured data to a JSON file.
    ----------------------------------------------------------------------
    Grava dados estruturados em um arquivo JSON.
    """
    directory = directory or OUTPUT_DIR

    directory.mkdir(parents=True, exist_ok=True)

    output_file = directory / filename

    with output_file.open("w", encoding="utf-8") as file:
        json.dump(
            data,
            file,
            ensure_ascii=False,
            indent=4,
        )


# ----------------------------------------------------------------------
# Migration context and reporting
# ----------------------------------------------------------------------

def create_migration_context() -> dict[str, Any]:
    """
    Creates the shared state used by all migration stages.
    ----------------------------------------------------------------------
    Cria o estado compartilhado utilizado por todas as etapas da migração.
    """
    return {
        "valid_rows": set(),
        "clients": [],
        "processes": [],
        "transactions": [],
        "rejected_clients": [],
        "rejected_processes": [],
        "rejected_transactions": [],
        "warnings": [],
        "client_ids": {},
        "process_ids": {},
        "client_by_row": {},
        "process_by_row": {},
    }


def add_rejection(
    collection: list[dict[str, Any]],
    row: dict[str, Any],
    reason: str,
) -> None:
    """
    Registers a rejected legacy record and its reason.
    ----------------------------------------------------------------------
    Registra um registro legado rejeitado e o respectivo motivo.
    """
    collection.append({
        "linha": row["_row_number"],
        "legado_id": row.get("id"),
        "motivo": reason,
    })


def add_warning(
    context: dict[str, Any],
    row: dict[str, Any],
    field: str,
    reason: str,
) -> None:
    """
    Registers a warning without rejecting the transaction.
    ----------------------------------------------------------------------
    Registra um aviso sem rejeitar o negócio.
    """
    context["warnings"].append({
        "linha": row["_row_number"],
        "legado_id": row.get("id"),
        "campo": field,
        "motivo": reason,
    })


# ----------------------------------------------------------------------
# Stage 1: Legacy ID validation
# ----------------------------------------------------------------------

def validate_legacy_ids(context: dict[str, Any]) -> None:
    """
    Validates legacy IDs and rejects invalid or duplicated records.
    ----------------------------------------------------------------------
    Valida os IDs legados e rejeita registros inválidos ou duplicados.
    """
    rows = read_legacy_rows()
    seen_ids = set()

    for row in rows:
        legacy_id = row.get("id", "").strip()

        if not legacy_id.isdigit() or int(legacy_id) <= 0:
            add_rejection(
                context["rejected_transactions"],
                row,
                "Invalid legacy ID.",
            )
            continue

        legacy_id = int(legacy_id)

        if legacy_id in seen_ids:
            add_rejection(
                context["rejected_transactions"],
                row,
                "Duplicated legacy ID.",
            )
            continue

        seen_ids.add(legacy_id)
        context["valid_rows"].add(row["_row_number"])


# ----------------------------------------------------------------------
# Stage 2: Client migration
# ----------------------------------------------------------------------

def migrate_clients(context: dict[str, Any]) -> None:
    """
    Validates customers and deduplicates them by CPF.
    ----------------------------------------------------------------------
    Valida os clientes e elimina duplicidades utilizando o CPF.
    """
    rows = read_legacy_rows()

    for row in rows:
        row_number = row["_row_number"]

        if row_number not in context["valid_rows"]:
            continue

        cpf = format_digits(row.get("cliente_cpf"))

        if not is_valid_cpf(cpf):
            add_rejection(
                context["rejected_clients"],
                row,
                "Invalid customer CPF.",
            )
            continue

        name = format_name(row.get("cliente_nome"))

        if cpf in context["client_ids"]:
            client_id = context["client_ids"][cpf]
            existing_client = context["clients"][client_id - 1]

            if name and existing_client["nome"] and (
                name != existing_client["nome"]
            ):
                add_warning(
                    context,
                    row,
                    "cliente_nome",
                    "Different name found for an existing CPF. "
                    "The first registered name was preserved.",
                )

            if not existing_client["nome"] and name:
                existing_client["nome"] = name

        else:
            client_id = len(context["clients"]) + 1

            context["clients"].append({
                "id": client_id,
                "nome": name,
                "cpf": cpf,
            })

            context["client_ids"][cpf] = client_id

        context["client_by_row"][row_number] = cpf


# ----------------------------------------------------------------------
# Stage 3: Process migration
# ----------------------------------------------------------------------

def migrate_processes(context: dict[str, Any]) -> None:
    """
    Validates processes and deduplicates them by formatted CNJ.
    ----------------------------------------------------------------------
    Valida os processos e elimina duplicidades pelo CNJ formatado.
    """
    rows = read_legacy_rows()

    for row in rows:
        row_number = row["_row_number"]

        if row_number not in context["valid_rows"]:
            continue

        cnj = format_digits(row.get("processo"))
        court = parse_court(row.get("tribunal"))

        if not validate_cnj(cnj):
            add_rejection(
                context["rejected_processes"],
                row,
                "Invalid CNJ number.",
            )
            continue

        if not court:
            add_rejection(
                context["rejected_processes"],
                row,
                "Unknown court.",
            )
            continue

        if get_cnj_court(cnj) != COURT_CODES[court]:
            add_rejection(
                context["rejected_processes"],
                row,
                "Court does not match the CNJ number.",
            )
            continue

        process_class = parse_process_class(row.get("classe"))

        if cnj in context["process_ids"]:
            process_id = context["process_ids"][cnj]
            existing_process = context["processes"][process_id - 1]

            if (
                process_class
                and existing_process["classe"]
                and process_class != existing_process["classe"]
            ):
                add_warning(
                    context,
                    row,
                    "classe",
                    "Different process class found for an existing CNJ. "
                    "The first registered class was preserved.",
                )

            if not existing_process["classe"] and process_class:
                existing_process["classe"] = process_class

        else:
            process_id = len(context["processes"]) + 1

            context["processes"].append({
                "id": process_id,
                "numero_cnj": cnj,
                "tribunal_sigla": court,
                "classe": process_class,
            })

            context["process_ids"][cnj] = process_id

        context["process_by_row"][row_number] = cnj


# ----------------------------------------------------------------------
# Stage 4: Transaction migration
# ----------------------------------------------------------------------

def migrate_transactions(context: dict[str, Any]) -> None:
    """
    Creates one transaction for each valid legacy record and links its entities.
    ----------------------------------------------------------------------
    Cria um negócio para cada registro legado válido e relaciona suas entidades.
    """
    rows = read_legacy_rows()

    for row in rows:
        row_number = row["_row_number"]

        if row_number not in context["valid_rows"]:
            continue

        cpf = context["client_by_row"].get(row_number)
        cnj = context["process_by_row"].get(row_number)

        if not cpf:
            add_rejection(
                context["rejected_transactions"],
                row,
                "Customer could not be migrated.",
            )
            continue

        if not cnj:
            add_rejection(
                context["rejected_transactions"],
                row,
                "Process could not be migrated.",
            )
            continue

        status = parse_status(row.get("status"))

        if not status:
            add_rejection(
                context["rejected_transactions"],
                row,
                "Invalid or unsupported transaction status.",
            )
            continue

        raw_amount = row.get("valor_bruto")
        amount = parse_money_to_cents(raw_amount)

        if amount is None:
            add_warning(
                context,
                row,
                "valor_bruto",
                "Invalid monetary value. NULL was assigned.",
            )

        raw_percentage = row.get("desagio")
        percentage = parse_percentage(raw_percentage)

        if percentage is None:
            add_warning(
                context,
                row,
                "desagio",
                "Invalid percentage. NULL was assigned.",
            )

        raw_date = row.get("data_compra")
        purchase_date = parse_purchase_date(raw_date)

        if purchase_date is None:
            add_warning(
                context,
                row,
                "data_compra",
                "Invalid purchase date. NULL was assigned.",
            )

        context["transactions"].append({
            "legado_id": int(row["id"]),
            "processo_id": context["process_ids"][cnj],
            "cliente_id": context["client_ids"][cpf],
            "valor_bruto_centavos": amount,
            "desagio_percentual": (
                str(percentage) if percentage is not None else None
            ),
            "status": status,
            "data_compra": purchase_date,
        })


# ----------------------------------------------------------------------
# Stage 5: DTO conversion and output generation
# ----------------------------------------------------------------------

def build_output_dto(context: dict[str, Any]) -> SaidaDTO:
    """
    Converts migration results into the defined DTO structures.
    ----------------------------------------------------------------------
    Converte os resultados da migração para as estruturas DTO definidas.
    """
    clients = [
        ClienteDTO(**client)
        for client in context["clients"]
    ]

    processes = [
        ProcessoDTO(**process)
        for process in context["processes"]
    ]

    transactions = [
        TransactionDTO(**transaction)
        for transaction in context["transactions"]
    ]

    rejected = RejeitadosDTO(
        clientes=[
            RegistroRejeitadoDTO(**item)
            for item in context["rejected_clients"]
        ],
        processos=[
            RegistroRejeitadoDTO(**item)
            for item in context["rejected_processes"]
        ],
        negocios=[
            RegistroRejeitadoDTO(**item)
            for item in context["rejected_transactions"]
        ],
    )

    return SaidaDTO(
        clientes=clients,
        processos=processes,
        negocios=transactions,
        rejeitados=rejected,
    )


def generate_report(context: dict[str, Any]) -> None:
    """
    Generates the main output JSON, auxiliary files and summary report.
    ----------------------------------------------------------------------
    Gera o JSON principal, os arquivos auxiliares e o relatório da migração.
    """
    total_rows = len(read_legacy_rows())

    report = {
        "total_linhas": total_rows,
        "negocios_migrados": len(context["transactions"]),
        "negocios_rejeitados": len(context["rejected_transactions"]),
        "clientes_migrados": len(context["clients"]),
        "clientes_rejeitados": len(context["rejected_clients"]),
        "processos_migrados": len(context["processes"]),
        "processos_rejeitados": len(context["rejected_processes"]),
        "total_avisos": len(context["warnings"]),
    }

    output_dto = build_output_dto(context)
    output_data = asdict(output_dto)

    write_json("saida.json", output_data, BASE_DIR)

    write_json("clientes.json", output_data["clientes"])
    write_json("processos.json", output_data["processos"])
    write_json("negocios.json", output_data["negocios"])

    write_json(
        "clientes_rejeitados.json",
        output_data["rejeitados"]["clientes"],
    )

    write_json(
        "processos_rejeitados.json",
        output_data["rejeitados"]["processos"],
    )

    write_json(
        "negocios_rejeitados.json",
        output_data["rejeitados"]["negocios"],
    )

    write_json("avisos.json", context["warnings"])
    write_json("relatorio_migracao.json", report)


# ----------------------------------------------------------------------
# Migration execution
# ----------------------------------------------------------------------

def migrate() -> None:
    """
    Executes all migration stages in the required order.
    ----------------------------------------------------------------------
    Executa todas as etapas da migração na ordem definida.
    """
    context = create_migration_context()

    validate_legacy_ids(context)
    migrate_clients(context)
    migrate_processes(context)
    migrate_transactions(context)
    generate_report(context)

    print("Migration completed.")
    print(f"Clients: {len(context['clients'])}")
    print(f"Processes: {len(context['processes'])}")
    print(f"Transactions: {len(context['transactions'])}")
    print(f"Warnings: {len(context['warnings'])}")
    print(f"Rejected transactions: {len(context['rejected_transactions'])}")
    print(f"Output directory: {OUTPUT_DIR}")


if __name__ == "__main__":
    migrate()
