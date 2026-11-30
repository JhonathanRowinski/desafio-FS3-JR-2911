import csv
import json

import pytest
import migrar


def generate_cnj(sequence: int, court_code: str = "826") -> str:
    """Generates a valid CNJ number for migration tests."""
    sequence_number = f"{sequence:07d}"
    year = "2025"
    branch = court_code[0]
    court = court_code[1:]
    origin = "0001"

    base_number = (
        sequence_number
        + year
        + branch
        + court
        + origin
        + "00"
    )

    check_digit = 98 - (int(base_number) % 97)

    return (
        f"{sequence_number}{check_digit:02d}"
        f"{year}{branch}{court}{origin}"
    )


def format_cnj(cnj: str) -> str:
    """Formats a CNJ number using its standard punctuation."""
    return (
        f"{cnj[:7]}-{cnj[7:9]}."
        f"{cnj[9:13]}.{cnj[13]}.{cnj[14:16]}.{cnj[16:]}"
    )


def create_legacy_csv(path, rows):
    """Creates a temporary legacy CSV file."""
    fieldnames = [
        "id",
        "cliente_nome",
        "cliente_cpf",
        "processo",
        "tribunal",
        "classe",
        "status",
        "valor_bruto",
        "desagio",
        "data_compra",
    ]

    with path.open("w", encoding="utf-8-sig", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def read_json(path):
    """Reads a generated JSON file."""
    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


def create_migration_rows():
    """Creates legacy records covering migration scenarios."""
    cnj_1 = generate_cnj(1)
    cnj_2 = generate_cnj(2)
    cnj_3 = generate_cnj(3)
    cnj_4 = generate_cnj(4)

    return [
        {
            "id": "1",
            "cliente_nome": "",
            "cliente_cpf": "529.982.247-25",
            "processo": cnj_1,
            "tribunal": "TJSP",
            "classe": "",
            "status": "EM ANDAMENTO",
            "valor_bruto": "R$ 1.500,00",
            "desagio": "7,25 %",
            "data_compra": "30/11/2026",
        },
        {
            "id": "2",
            "cliente_nome": "João Silva",
            "cliente_cpf": "52998224725",
            "processo": format_cnj(cnj_1),
            "tribunal": "Tribunal de Justiça de São Paulo",
            "classe": "Execução",
            "status": "CONCLUIDA",
            "valor_bruto": "100,00",
            "desagio": "12%",
            "data_compra": "2026-11-30",
        },
        {
            "id": "3",
            "cliente_nome": "Outro Nome",
            "cliente_cpf": "52998224725",
            "processo": cnj_1,
            "tribunal": "TJSP",
            "classe": "Cumprimento",
            "status": "CANCELADA APOS ASSINATURA",
            "valor_bruto": "ABC 1500",
            "desagio": "12%%",
            "data_compra": "31/02/2026",
        },
        {
            "id": "4",
            "cliente_nome": "Cliente Inválido",
            "cliente_cpf": "11111111111",
            "processo": cnj_2,
            "tribunal": "TJSP",
            "classe": "Execução",
            "status": "EM ANDAMENTO",
            "valor_bruto": "500,00",
            "desagio": "5%",
            "data_compra": "01/01/2026",
        },
        {
            "id": "5",
            "cliente_nome": "Maria",
            "cliente_cpf": "11144477735",
            "processo": "123456789",
            "tribunal": "TJSP",
            "classe": "Execução",
            "status": "EM ANDAMENTO",
            "valor_bruto": "500,00",
            "desagio": "5%",
            "data_compra": "01/01/2026",
        },
        {
            "id": "6",
            "cliente_nome": "Pedro",
            "cliente_cpf": "93541134780",
            "processo": cnj_1,
            "tribunal": "TJRJ",
            "classe": "Execução",
            "status": "EM ANDAMENTO",
            "valor_bruto": "500,00",
            "desagio": "5%",
            "data_compra": "01/01/2026",
        },
        {
            "id": "7",
            "cliente_nome": "Ana",
            "cliente_cpf": "12345678909",
            "processo": cnj_3,
            "tribunal": "TJSP",
            "classe": "Execução",
            "status": "STATUS DESCONHECIDO",
            "valor_bruto": "500,00",
            "desagio": "5%",
            "data_compra": "01/01/2026",
        },
        {
            "id": "1",
            "cliente_nome": "Duplicado",
            "cliente_cpf": "52998224725",
            "processo": cnj_1,
            "tribunal": "TJSP",
            "classe": "Execução",
            "status": "CONCLUIDO",
            "valor_bruto": "500,00",
            "desagio": "5%",
            "data_compra": "01/01/2026",
        },
        {
            "id": "9",
            "cliente_nome": "Carlos",
            "cliente_cpf": "98765432100",
            "processo": cnj_4,
            "tribunal": "TRIBUNAL DESCONHECIDO",
            "classe": "Execução",
            "status": "EM ANDAMENTO",
            "valor_bruto": "500,00",
            "desagio": "5%",
            "data_compra": "01/01/2026",
        },
    ]


@pytest.fixture
def migration_rows():
    """Provides legacy records for migration tests."""
    return create_migration_rows()


@pytest.fixture
def run_migration(tmp_path, monkeypatch):
    """Runs migration using an isolated temporary environment."""

    def execute(rows):
        input_file = tmp_path / "legado.csv"
        output_dir = tmp_path / "saida"

        create_legacy_csv(input_file, rows)

        monkeypatch.setattr(migrar, "INPUT_FILE", input_file)
        monkeypatch.setattr(migrar, "OUTPUT_DIR", output_dir)
        monkeypatch.setattr(migrar, "BASE_DIR", tmp_path)

        migrar.migrate()

        return (
            read_json(tmp_path / "saida.json"),
            output_dir,
        )

    return execute
