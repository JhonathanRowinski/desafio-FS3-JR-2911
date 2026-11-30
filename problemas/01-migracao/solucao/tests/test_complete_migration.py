from tests.helpers import read_json


def test_complete_migration(migration_rows, run_migration):
    """
    Validate the complete migration flow, including valid, duplicated and
    invalid records, ensuring correct migration results, rejections and warnings.

    Valida o fluxo completo de migração, incluindo registros válidos,
    duplicados e inválidos, garantindo resultados, rejeições e avisos corretos.
    """
    output, output_dir = run_migration(migration_rows)

    clients = read_json(output_dir / "clientes.json")
    processes = read_json(output_dir / "processos.json")
    businesses = read_json(output_dir / "negocios.json")
    warnings = read_json(output_dir / "avisos.json")
    report = read_json(output_dir / "relatorio_migracao.json")

    rejected_clients = read_json(output_dir / "clientes_rejeitados.json")
    rejected_processes = read_json(output_dir / "processos_rejeitados.json")
    rejected_businesses = read_json(output_dir / "negocios_rejeitados.json")

    # Validate migrated records.
    assert len(clients) == 5
    assert len(processes) == 3
    assert len(businesses) == 3

    # Validate client data.
    assert clients[0]["nome"] == "JOÃO SILVA"
    assert clients[0]["cpf"] == "52998224725"

    # Validate process data.
    assert processes[0]["tribunal_sigla"] == "TJSP"

    # Validate business data.
    assert all(business["cliente_id"] == 1 for business in businesses)
    assert all(business["processo_id"] == 1 for business in businesses)

    # Validate warnings.
    assert len(warnings) == 5

    # Validate rejected records.
    assert len(rejected_clients) == 1
    assert len(rejected_processes) == 3
    assert len(rejected_businesses) == 6

    # Validate migration report.
    assert report["total_linhas"] == 9
    assert report["negocios_migrados"] == 3
    assert report["negocios_rejeitados"] == 6
    assert report["clientes_migrados"] == 5
    assert report["clientes_rejeitados"] == 1
    assert report["processos_migrados"] == 3
    assert report["processos_rejeitados"] == 3
    assert report["total_avisos"] == 5