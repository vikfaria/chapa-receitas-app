-- ============================================
-- ADMIN DATA RESET - Chapa & Receitas MZ
-- Remove all data from victor.jfaria@gmail.com organization
-- Keeps the user and organization, but cleans all operational data
-- ============================================
--
-- This script will delete all operational data from the admin's organization:
-- - Deliveries, Contracts, Drivers, Vehicles
-- - Wallet transactions, Costs, Settlements
-- - Schedules and Routes
-- but will KEEP the user and organization
-- ============================================

DO $$
DECLARE
    v_admin_email TEXT := 'victor.jfaria@gmail.com';
    v_admin_user_id UUID;
    v_admin_org_id UUID;
BEGIN
    RAISE NOTICE '══════════════════════════════════════════════════════════';
    RAISE NOTICE 'STARTING ADMIN DATA RESET';
    RAISE NOTICE 'Admin email: %', v_admin_email;
    RAISE NOTICE '══════════════════════════════════════════════════════════';
    
    -- ============================================
    -- STEP 1: Find the admin user
    -- ============================================
    SELECT id INTO v_admin_user_id 
    FROM auth.users 
    WHERE email = v_admin_email 
    LIMIT 1;
    
    IF v_admin_user_id IS NULL THEN
        RAISE EXCEPTION 'ERROR: Admin user % not found in auth.users!', v_admin_email;
    END IF;
    
    RAISE NOTICE '✓ Step 1: Found admin user_id: %', v_admin_user_id;
    
    -- ============================================
    -- STEP 2: Find the admin's organization
    -- ============================================
    SELECT organization_id INTO v_admin_org_id
    FROM organization_members
    WHERE user_id = v_admin_user_id
    LIMIT 1;
    
    IF v_admin_org_id IS NULL THEN
        RAISE EXCEPTION 'ERROR: Admin user has no organization!';
    END IF;
    
    RAISE NOTICE '✓ Step 2: Found admin organization_id: %', v_admin_org_id;
    
    -- ============================================
    -- STEP 3: Delete ALL data from admin's organization
    -- ============================================
    RAISE NOTICE '';
    RAISE NOTICE '--- Deleting all data from admin organization ---';
    
    -- wallet_transactions
    DELETE FROM wallet_transactions WHERE organization_id = v_admin_org_id;
    RAISE NOTICE '✓ Deleted wallet_transactions';
    
    -- schedule_exceptions
    DELETE FROM schedule_exceptions WHERE organization_id = v_admin_org_id;
    RAISE NOTICE '✓ Deleted schedule_exceptions';
    
    -- schedule_entries (if exists)
    BEGIN
        DELETE FROM schedule_entries WHERE organization_id = v_admin_org_id;
        RAISE NOTICE '✓ Deleted schedule_entries';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ schedule_entries table does not exist';
    END;
    
    -- deliveries
    DELETE FROM deliveries WHERE organization_id = v_admin_org_id;
    RAISE NOTICE '✓ Deleted deliveries';
    
    -- settlements (if exists)
    BEGIN
        DELETE FROM settlements WHERE organization_id = v_admin_org_id;
        RAISE NOTICE '✓ Deleted settlements';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ settlements table does not exist';
    END;
    
    -- contracts
    DELETE FROM contracts WHERE organization_id = v_admin_org_id;
    RAISE NOTICE '✓ Deleted contracts';
    
    -- routes (if exists)
    BEGIN
        DELETE FROM routes WHERE organization_id = v_admin_org_id;
        RAISE NOTICE '✓ Deleted routes';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ routes table does not exist';
    END;
    
    -- fixed_costs
    DELETE FROM fixed_costs WHERE organization_id = v_admin_org_id;
    RAISE NOTICE '✓ Deleted fixed_costs';
    
    -- maintenance_records (if exists)
    BEGIN
        DELETE FROM maintenance_records WHERE organization_id = v_admin_org_id;
        RAISE NOTICE '✓ Deleted maintenance_records';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ maintenance_records table does not exist';
    END;
    
    -- vehicle_documents (if exists)
    BEGIN
        DELETE FROM vehicle_documents WHERE organization_id = v_admin_org_id;
        RAISE NOTICE '✓ Deleted vehicle_documents';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ vehicle_documents table does not exist';
    END;
    
    -- drivers
    DELETE FROM drivers WHERE organization_id = v_admin_org_id;
    RAISE NOTICE '✓ Deleted drivers';
    
    -- vehicles
    DELETE FROM vehicles WHERE organization_id = v_admin_org_id;
    RAISE NOTICE '✓ Deleted vehicles';
    
    -- payments (if exists)
    BEGIN
        DELETE FROM payments WHERE organization_id = v_admin_org_id;
        RAISE NOTICE '✓ Deleted payments';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ payments table does not exist';
    END;
    
    -- ============================================
    -- FINAL SUMMARY
    -- ============================================
    RAISE NOTICE '';
    RAISE NOTICE '══════════════════════════════════════════════════════════';
    RAISE NOTICE 'ADMIN DATA RESET COMPLETE! ✅';
    RAISE NOTICE '══════════════════════════════════════════════════════════';
    RAISE NOTICE 'Admin user preserved: %', v_admin_email;
    RAISE NOTICE 'User ID: %', v_admin_user_id;
    RAISE NOTICE 'Organization ID: %', v_admin_org_id;
    RAISE NOTICE 'All operational data has been deleted';
    RAISE NOTICE 'User and organization remain intact';
    RAISE NOTICE '══════════════════════════════════════════════════════════';
    
END $$;
