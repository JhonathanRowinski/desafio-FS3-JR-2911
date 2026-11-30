from tests.helpers import read_json


def test_migrate_entities_and_deduplicate(migration_rows, run_migration):
    """
    Validate client and process deduplication by CPF and CNJ, ensuring that
    every valid legacy transaction generates a separate business record.

    Valida a deduplicação de clientes e processos por CPF e CNJ, garantindo
    que cada transação legada válida gere um registro de negócio independente.
    """
    rows = migration_rows[:3]

    # Keep optional fields valid to isolate entity deduplication warnings.
    rows[2]["valor_bruto"] = "500,00"
    rows[2]["desagio"] = "5%"
    rows[2]["data_compra"] = "01/01/2026"

    output, output_dir = run_migration(rows)

    clients = read_json(output_dir / "clientes.json")
    processes = read_json(output_dir / "processos.json")
    businesses = read_json(output_dir / "negocios.json")
    warnings = read_json(output_dir / "avisos.json")

    # Repeated CPF must generate only one client.
    assert len(clients) == 1

    # Repeated CNJ must generate only one process.
    assert len(processes) == 1

    # Every valid legacy transaction must generate a business.
    assert len(businesses) == 3

    # All businesses must reference the same client and process.
    assert {business["cliente_id"] for business in businesses} == {1}
    assert {business["processo_id"] for business in businesses} == {1}

    # Conflicting client name and process class must generate warnings.
    assert len(warnings) == 2

    # The first valid non-empty client name and process class are preserved.
    assert clients[0]["nome"] == "JOÃO SILVA"
    assert processes[0]["classe"] == "Execução"