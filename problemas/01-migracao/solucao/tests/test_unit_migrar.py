from datetime import date
from decimal import Decimal

import pytest

import migrar


# ----------------------------------------------------------------------
# Formatting
# ----------------------------------------------------------------------

def test_format_digits_removes_non_numeric_characters():
    """
    Ensures digit formatting removes punctuation and whitespace.
    ----------------------------------------------------------------------
    Garante que a formatação de dígitos remova pontuação e espaços.
    """
    cases = {
        "529.982.247-25": "52998224725",
        "000.123/456-78": "00012345678",
        " 12 34 ": "1234",
        "": "",
        None: "",
        12345: "12345",
    }

    for value, expected in cases.items():
        assert migrar.format_digits(value) == expected


def test_format_name_standardizes_whitespace_and_uppercase():
    """
    Ensures customer names use uppercase and single spaces.
    ----------------------------------------------------------------------
    Garante que nomes de clientes usem letras maiúsculas e espaços únicos.
    """
    cases = {
        "  João   Silva ": "JOÃO SILVA",
        "maria de souza": "MARIA DE SOUZA",
        "ANA\tPAULA\nSANTOS": "ANA PAULA SANTOS",
        "": "",
        None: "",
    }

    for value, expected in cases.items():
        assert migrar.format_name(value) == expected


def test_format_key_removes_accents_case_and_punctuation():
    """
    Ensures lookup keys are independent of accents, case and punctuation.
    ----------------------------------------------------------------------
    Garante que chaves de busca ignorem acentos, maiúsculas e pontuação.
    """
    assert migrar.format_key(" Tribunal de Justiça - São Paulo ") == (
        "TRIBUNALDEJUSTICASAOPAULO"
    )
    assert migrar.format_key("t.j.s.p.") == "TJSP"
    assert migrar.format_key(None) == ""


def test_format_spaces_handles_empty_and_repeated_whitespace():
    """
    Ensures whitespace formatting handles empty and irregular values.
    ----------------------------------------------------------------------
    Garante que a formatação de espaços trate valores vazios e irregulares.
    """
    assert migrar.format_spaces("  texto   com   espaços ") == "texto com espaços"
    assert migrar.format_spaces("") == ""
    assert migrar.format_spaces(None) == ""


# ----------------------------------------------------------------------
# CPF validation
# ----------------------------------------------------------------------

@pytest.mark.parametrize(
    "cpf",
    [
        "52998224725",
        "529.982.247-25",
        " 529.982.247-25 ",
    ],
)
def test_is_valid_cpf_accepts_valid_formatted_values(cpf):
    """
    Ensures valid CPFs are accepted with or without punctuation.
    ----------------------------------------------------------------------
    Garante que CPFs válidos sejam aceitos com ou sem pontuação.
    """
    assert migrar.is_valid_cpf(cpf)


@pytest.mark.parametrize(
    "cpf",
    [
        "11111111111",
        "00000000000",
        "22222222222",
        "52998224724",
        "123",
        "5299822472",
        "529982247250",
        "",
        None,
        "abcdefghijk",
    ],
)
def test_is_valid_cpf_rejects_invalid_values(cpf):
    """
    Ensures invalid lengths, repeated digits and incorrect check digits fail.
    ----------------------------------------------------------------------
    Garante que tamanhos inválidos, dígitos repetidos e verificadores incorretos falhem.
    """
    assert not migrar.is_valid_cpf(cpf)


# ----------------------------------------------------------------------
# CNJ validation
# ----------------------------------------------------------------------

@pytest.mark.parametrize(
    "cnj",
    [
        "0000001-45.2024.8.26.0001",
        "00000014520248260001",
        " 0000001-45.2024.8.26.0001 ",
    ],
)
def test_validate_cnj_accepts_valid_formatted_values(cnj):
    """
    Ensures valid CNJ numbers are accepted in supported visual formats.
    ----------------------------------------------------------------------
    Garante que números CNJ válidos sejam aceitos nos formatos visuais suportados.
    """
    assert migrar.validate_cnj(cnj)


@pytest.mark.parametrize(
    "cnj",
    [
        "0000001-44.2024.8.26.0001",
        "123",
        "0000001452024826000",
        "000000145202482600011",
        "",
        None,
        "abcdefghijklmnopqrst",
    ],
)
def test_validate_cnj_rejects_invalid_values(cnj):
    """
    Ensures invalid check digits, lengths and non-numeric values are rejected.
    ----------------------------------------------------------------------
    Garante que dígitos verificadores, tamanhos e valores não numéricos inválidos sejam rejeitados.
    """
    assert not migrar.validate_cnj(cnj)


def test_get_cnj_court_extracts_court_code_only_from_twenty_digits():
    """
    Ensures the CNJ court code is extracted only from a correctly sized number.
    ----------------------------------------------------------------------
    Garante que o código do tribunal seja extraído apenas de um número com tamanho correto.
    """
    assert migrar.get_cnj_court("0000001-45.2024.8.26.0001") == "826"
    assert migrar.get_cnj_court("123") is None
    assert migrar.get_cnj_court(None) is None


# ----------------------------------------------------------------------
# Court and process class parsing
# ----------------------------------------------------------------------

@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("TJSP", "TJSP"),
        ("tjsp", "TJSP"),
        ("Tribunal de Justiça de São Paulo", "TJSP"),
        (" TRIBUNAL DE JUSTIÇA DE SÃO PAULO ", "TJSP"),
    ],
)
def test_parse_court_accepts_supported_aliases(value, expected):
    """
    Ensures supported court acronyms and official names resolve consistently.
    ----------------------------------------------------------------------
    Garante que siglas e nomes oficiais aceitos sejam identificados corretamente.
    """
    assert migrar.parse_court(value) == expected


@pytest.mark.parametrize("value", ["", None, "Tribunal desconhecido", "XYZ"])
def test_parse_court_rejects_unknown_or_empty_values(value):
    """
    Ensures unknown and empty court values do not resolve to a court.
    ----------------------------------------------------------------------
    Garante que valores de tribunal vazios ou desconhecidos não sejam identificados.
    """
    assert migrar.parse_court(value) is None


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("Procedimento Comum", "Procedimento Comum"),
        ("  Procedimento   Comum ", "Procedimento Comum"),
        ("Execução", "Execução"),
        ("", None),
        (None, None),
        ("Não se aplica", None),
        ("NAO SE APLICA", None),
    ],
)
def test_parse_process_class_formats_supported_values(value, expected):
    """
    Ensures process classes are whitespace-formatted and empty placeholders become None.
    ----------------------------------------------------------------------
    Garante que classes processuais tenham os espaços formatados e marcadores vazios virem None.
    """
    assert migrar.parse_process_class(value) == expected


# ----------------------------------------------------------------------
# Status parsing
# ----------------------------------------------------------------------

@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("Em andamento", "EM_ANDAMENTO"),
        ("EM_ANDAMENTO", "EM_ANDAMENTO"),
        ("Concluída", "CONCLUIDO"),
        ("Cancelada", "CANCELADO"),
        ("Cancelada após assinatura", "CANCELADO"),
        ("Perdida", "PERDIDO"),
    ],
)
def test_parse_status_accepts_supported_legacy_aliases(value, expected):
    """
    Ensures supported legacy status variants map to destination statuses.
    ----------------------------------------------------------------------
    Garante que variações de status do legado sejam convertidas para os status de destino.
    """
    assert migrar.parse_status(value) == expected


@pytest.mark.parametrize(
    "value",
    ["", None, "Status desconhecido", "EM_ANALISE", "CANCELAMENTO", "123"],
)
def test_parse_status_rejects_unknown_or_empty_values(value):
    """
    Ensures unsupported and empty statuses are not mapped.
    ----------------------------------------------------------------------
    Garante que status vazios ou não aceitos não sejam mapeados.
    """
    assert migrar.parse_status(value) is None


# ----------------------------------------------------------------------
# Percentage parsing
# ----------------------------------------------------------------------

@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("25%", Decimal("25.00")),
        ("25", Decimal("25.00")),
        ("12,5", Decimal("12.50")),
        ("12.5%", Decimal("12.50")),
        ("0", Decimal("0.00")),
        ("100", Decimal("100.00")),
        (" 7,25 % ", Decimal("7.25")),
        (" 7,25   % ", Decimal("7.25")),
    ],
)
def test_parse_percentage_accepts_valid_values(value, expected):
    """
    Ensures valid percentages are converted to two-decimal Decimal values.
    ----------------------------------------------------------------------
    Garante que percentuais válidos sejam convertidos para Decimal com duas casas.
    """
    assert migrar.parse_percentage(value) == expected


@pytest.mark.parametrize(
    "value",
    [
        "100,01",
        "100.1",
        "-0,01",
        "-1",
        "101",
        "abc",
        "12%%",
        "%12",
        "12,3,4",
        "1.2.3",
        "%",
        "",
        None,
        "NaN",
        "Infinity",
    ],
)
def test_parse_percentage_rejects_invalid_values(value):
    """
    Ensures out-of-range, malformed and non-finite percentages are rejected.
    ----------------------------------------------------------------------
    Garante que percentuais fora do intervalo, malformados ou não finitos sejam rejeitados.
    """
    assert migrar.parse_percentage(value) is None


# ----------------------------------------------------------------------
# Monetary parsing
# ----------------------------------------------------------------------

@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("1.500", 150000),
        ("1500", 150000),
        ("1500.00", 150000),
        ("1500,00", 150000),
        ("1.500,00", 150000),
        ("R$ 1.500,00", 150000),
        ("R$ 1500", 150000),
        ("R$ 1500,00", 150000),
        ("R$ 1500.00", 150000),
        ("1500.0", 150000),
        ("0", 0),
        ("0,00", 0),
        ("12,5", 1250),
    ],
)
def test_parse_money_to_cents_accepts_valid_values(value, expected):
    """
    Ensures supported Brazilian and decimal monetary formats become cents.
    ----------------------------------------------------------------------
    Garante que formatos monetários brasileiros e decimais aceitos virem centavos.
    """
    assert migrar.parse_money_to_cents(value) == expected


@pytest.mark.parametrize(
    "value",
    [
        "ABC 1500",
        "1abc500",
        "1abc500,00",
        "RS 1.500,00",
        "1500,",
        "1500,000",
        "1500.000",
        "1500,0000",
        "1,2,3",
        "1.50.00",
        ".50",
        ",50",
        "1..500",
        "",
        None,
        "R$",
        "R$ abc",
    ],
)
def test_parse_money_to_cents_rejects_malformed_values(value):
    """
    Ensures arbitrary letters, malformed separators and incomplete amounts fail.
    ----------------------------------------------------------------------
    Garante que letras arbitrárias, separadores malformados e valores incompletos falhem.
    """
    assert migrar.parse_money_to_cents(value) is None


# ----------------------------------------------------------------------
# Purchase date parsing
# ----------------------------------------------------------------------

@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("01/02/2025", "2025-02-01"),
        ("2025-02-01", "2025-02-01"),
        ("2025-02-01 10:20:30", "2025-02-01"),
        ("01/02/2025 10:20:30", "2025-02-01"),
        (" 01/02/2025 ", "2025-02-01"),
    ],
)
def test_parse_purchase_date_accepts_supported_formats(value, expected):
    """
    Ensures supported date formats are converted to ISO date strings.
    ----------------------------------------------------------------------
    Garante que formatos de data aceitos sejam convertidos para strings no padrão ISO.
    """
    assert migrar.parse_purchase_date(value) == expected


@pytest.mark.parametrize(
    "value",
    [
        "31/02/2025",
        "29/02/2025",
        "2025-13-01",
        "2025-02-30",
        "01-02-2025",
        "2025/02/01",
        "2025-02-01T10:20:30",
        "not a date",
        "0000-00-00",
        "",
        None,
    ],
)
def test_parse_purchase_date_rejects_invalid_or_empty_values(value):
    """
    Ensures impossible, unsupported and empty dates return None.
    ----------------------------------------------------------------------
    Garante que datas impossíveis, não suportadas ou vazias retornem None.
    """
    assert migrar.parse_purchase_date(value) is None
