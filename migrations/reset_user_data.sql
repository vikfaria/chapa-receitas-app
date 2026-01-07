-- ============================================
-- RESET: Limpar todos os dados do utilizador
-- Versão robusta - ignora tabelas que não existem
-- ============================================

DO $$
DECLARE
    target_org_id UUID := 'd3c2c2ba-7f9b-4902-9df4-84fe9a934e2c';
BEGIN
    RAISE NOTICE 'Limpando dados da organização: %', target_org_id;

    -- wallet_transactions
    BEGIN
        DELETE FROM wallet_transactions WHERE organization_id = target_org_id;
        RAISE NOTICE 'wallet_transactions limpos';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE 'wallet_transactions não existe';
    END;

    -- deliveries
    BEGIN
        DELETE FROM deliveries WHERE organization_id = target_org_id;
        RAISE NOTICE 'deliveries limpos';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE 'deliveries não existe';
    END;

    -- contracts
    BEGIN
        DELETE FROM contracts WHERE organization_id = target_org_id;
        RAISE NOTICE 'contracts limpos';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE 'contracts não existe';
    END;

    -- routes
    BEGIN
        DELETE FROM routes WHERE organization_id = target_org_id;
        RAISE NOTICE 'routes limpos';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE 'routes não existe';
    END;

    -- fixed_costs
    BEGIN
        DELETE FROM fixed_costs WHERE organization_id = target_org_id;
        RAISE NOTICE 'fixed_costs limpos';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE 'fixed_costs não existe';
    END;

    -- maintenance_records
    BEGIN
        DELETE FROM maintenance_records WHERE organization_id = target_org_id;
        RAISE NOTICE 'maintenance_records limpos';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE 'maintenance_records não existe';
    END;

    -- schedule_entries
    BEGIN
        DELETE FROM schedule_entries WHERE organization_id = target_org_id;
        RAISE NOTICE 'schedule_entries limpos';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE 'schedule_entries não existe';
    END;

    -- drivers
    BEGIN
        DELETE FROM drivers WHERE organization_id = target_org_id;
        RAISE NOTICE 'drivers limpos';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE 'drivers não existe';
    END;

    -- vehicles
    BEGIN
        DELETE FROM vehicles WHERE organization_id = target_org_id;
        RAISE NOTICE 'vehicles limpos';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE 'vehicles não existe';
    END;

    -- payments
    BEGIN
        DELETE FROM payments WHERE organization_id = target_org_id;
        RAISE NOTICE 'payments limpos';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE 'payments não existe';
    END;

    -- subscriptions
    BEGIN
        DELETE FROM subscriptions WHERE organization_id = target_org_id;
        RAISE NOTICE 'subscriptions limpos';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE 'subscriptions não existe';
    END;

    RAISE NOTICE '✅ Reset completo!';
END $$;
