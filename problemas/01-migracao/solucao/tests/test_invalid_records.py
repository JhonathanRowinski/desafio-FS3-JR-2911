def test_reject_invalid_migration_records(migration_rows, run_migration):
    """
    Validate the rejection of records with invalid required data, including
    invalid CPFs, CNJs, court mismatches, unsupported statuses and duplicate IDs.

    Valida a rejeição de registros com dados obrigatórios inválidos, incluindo
    CPFs, CNJs, tribunais incompatíveis, status não suportados e IDs duplicados.
    """
    output, output_dir = run_migration(migration_rows)

    rejected_clients = output["rejeitados"]["clientes"]
    rejected_processes = output["rejeitados"]["processos"]
    rejected_businesses = output["rejeitados"]["negocios"]

    # Invalid CPF must reject the client.
    assert len(rejected_clients) == 1
    assert rejected_clients[0]["legado_id"] == "4"

    # Invalid CNJ, mismatched court and unknown court must reject processes.
    assert len(rejected_processes) == 3

    rejected_process_ids = {
        record["legado_id"] for record in rejected_processes
    }

    assert rejected_process_ids == {"5", "6", "9"}

    # Businesses depending on rejected entities, invalid status or duplicate
    # legacy IDs must also be rejected.
    assert len(rejected_businesses) == 6

    rejected_business_ids = {
        record["legado_id"] for record in rejected_businesses
    }

    assert rejected_business_ids == {"1", "4", "5", "6", "7", "9"}