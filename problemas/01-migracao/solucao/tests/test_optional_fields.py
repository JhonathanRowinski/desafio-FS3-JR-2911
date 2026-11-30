from tests.helpers import read_json


def test_preserve_transactions_with_invalid_optional_fields(
    migration_rows,
    run_migration,
):
    """
    Validate that invalid optional fields generate warnings and are stored
    as null without preventing otherwise valid business transactions from migrating.

    Valida que campos opcionais inválidos gerem avisos e sejam armazenados
    como nulos, sem impedir a migração de negócios com dados obrigatórios válidos.
    """
    # This row has invalid optional fields but valid required data.
    row = migration_rows[2]

    output, output_dir = run_migration([row])

    clients = read_json(output_dir / "clientes.json")
    processes = read_json(output_dir / "processos.json")
    businesses = read_json(output_dir / "negocios.json")
    warnings = read_json(output_dir / "avisos.json")

    # Invalid optional fields must not prevent entity migration.
    assert len(clients) == 1
    assert len(processes) == 1

    # The business must still be migrated.
    assert len(businesses) == 1

    business = businesses[0]

    # Invalid optional values must be stored as null.
    assert business["valor_bruto_centavos"] is None
    assert business["desagio_percentual"] is None
    assert business["data_compra"] is None

    # Status alias must be normalized.
    assert business["status"] == "CANCELADO"

    # Each invalid optional field must generate a warning.
    assert len(warnings) == 3

    # No business should be rejected.
    assert output["rejeitados"]["negocios"] == []