-- ============================================
-- COMPLETE DATA RESET - Chapa & Receitas MZ
-- Remove all users and data except victor.jfaria@gmail.com
-- ============================================
--
-- WARNING: This script is DESTRUCTIVE and IRREVERSIBLE!
-- It will delete all users and organizations except the administrator.
-- Execute this script in Supabase SQL Editor with admin privileges.
--
-- IMPORTANT: Make sure you have a backup before running this!
-- ============================================

DO $$
DECLARE
    v_admin_email TEXT := 'victor.jfaria@gmail.com';
    v_admin_user_id UUID;
    v_admin_org_id UUID;
    v_deleted_users INT := 0;
    v_deleted_orgs INT := 0;
BEGIN
    RAISE NOTICE '══════════════════════════════════════════════════════════';
    RAISE NOTICE 'STARTING COMPLETE DATA RESET';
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
        RAISE NOTICE '⚠ Warning: Admin user has no organization. Creating one...';
        
        -- Create organization for admin
        INSERT INTO organizations (name, email, status)
        VALUES (v_admin_email, v_admin_email, 'active')
        RETURNING id INTO v_admin_org_id;
        
        -- Add admin as owner
        INSERT INTO organization_members (organization_id, user_id, role)
        VALUES (v_admin_org_id, v_admin_user_id, 'owner');
        
        RAISE NOTICE '✓ Created organization for admin: %', v_admin_org_id;
    ELSE
        RAISE NOTICE '✓ Step 2: Found admin organization_id: %', v_admin_org_id;
    END IF;
    
    -- ============================================
    -- STEP 3: Delete data from OTHER organizations
    -- ============================================
    RAISE NOTICE '';
    RAISE NOTICE '--- Deleting data from other organizations ---';
    
    -- wallet_transactions
    DELETE FROM wallet_transactions WHERE organization_id != v_admin_org_id;
    RAISE NOTICE '✓ Deleted wallet_transactions from other orgs';
    
    -- schedule_exceptions
    DELETE FROM schedule_exceptions WHERE organization_id != v_admin_org_id;
    RAISE NOTICE '✓ Deleted schedule_exceptions from other orgs';
    
    -- schedule_entries (if exists)
    BEGIN
        DELETE FROM schedule_entries WHERE organization_id != v_admin_org_id;
        RAISE NOTICE '✓ Deleted schedule_entries from other orgs';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ schedule_entries table does not exist';
    END;
    
    -- deliveries
    DELETE FROM deliveries WHERE organization_id != v_admin_org_id;
    RAISE NOTICE '✓ Deleted deliveries from other orgs';
    
    -- settlements (if exists)
    BEGIN
        DELETE FROM settlements WHERE organization_id != v_admin_org_id;
        RAISE NOTICE '✓ Deleted settlements from other orgs';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ settlements table does not exist';
    END;
    
    -- contracts
    DELETE FROM contracts WHERE organization_id != v_admin_org_id;
    RAISE NOTICE '✓ Deleted contracts from other orgs';
    
    -- routes (if exists)
    BEGIN
        DELETE FROM routes WHERE organization_id != v_admin_org_id;
        RAISE NOTICE '✓ Deleted routes from other orgs';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ routes table does not exist';
    END;
    
    -- fixed_costs
    DELETE FROM fixed_costs WHERE organization_id != v_admin_org_id;
    RAISE NOTICE '✓ Deleted fixed_costs from other orgs';
    
    -- maintenance_records (if exists)
    BEGIN
        DELETE FROM maintenance_records WHERE organization_id != v_admin_org_id;
        RAISE NOTICE '✓ Deleted maintenance_records from other orgs';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ maintenance_records table does not exist';
    END;
    
    -- vehicle_documents (if exists)
    BEGIN
        DELETE FROM vehicle_documents WHERE organization_id != v_admin_org_id;
        RAISE NOTICE '✓ Deleted vehicle_documents from other orgs';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ vehicle_documents table does not exist';
    END;
    
    -- drivers
    DELETE FROM drivers WHERE organization_id != v_admin_org_id;
    RAISE NOTICE '✓ Deleted drivers from other orgs';
    
    -- vehicles
    DELETE FROM vehicles WHERE organization_id != v_admin_org_id;
    RAISE NOTICE '✓ Deleted vehicles from other orgs';
    
    -- payments (if exists)
    BEGIN
        DELETE FROM payments WHERE organization_id != v_admin_org_id;
        RAISE NOTICE '✓ Deleted payments from other orgs';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ payments table does not exist';
    END;
    
    -- subscriptions (if exists)
    BEGIN
        DELETE FROM subscriptions WHERE organization_id != v_admin_org_id;
        RAISE NOTICE '✓ Deleted subscriptions from other orgs';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ subscriptions table does not exist';
    END;
    
    -- ============================================
    -- STEP 4: Delete system_logs from other admins
    -- ============================================
    BEGIN
        DELETE FROM system_logs 
        WHERE user_id != v_admin_user_id 
        AND user_id IS NOT NULL;
        RAISE NOTICE '✓ Deleted system_logs from other admins';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ system_logs table does not exist';
    END;
    
    -- ============================================
    -- STEP 5: Delete other organization members
    -- ============================================
    RAISE NOTICE '';
    RAISE NOTICE '--- Deleting other organization members ---';
    
    DELETE FROM organization_members WHERE organization_id != v_admin_org_id;
    RAISE NOTICE '✓ Deleted organization_members from other orgs';
    
    -- ============================================
    -- STEP 6: Delete other organizations
    -- ============================================
    RAISE NOTICE '';
    RAISE NOTICE '--- Deleting other organizations ---';
    
    SELECT COUNT(*) INTO v_deleted_orgs FROM organizations WHERE id != v_admin_org_id;
    DELETE FROM organizations WHERE id != v_admin_org_id;
    RAISE NOTICE '✓ Deleted % organizations', v_deleted_orgs;
    
    -- ============================================
    -- STEP 7: Delete other users from auth.users
    -- ============================================
    RAISE NOTICE '';
    RAISE NOTICE '--- Deleting other users from auth.users ---';
    
    SELECT COUNT(*) INTO v_deleted_users FROM auth.users WHERE id != v_admin_user_id;
    
    -- Note: Deleting from auth.users requires service_role or proper permissions
    -- This will cascade delete related records due to ON DELETE CASCADE
    DELETE FROM auth.users WHERE id != v_admin_user_id;
    
    RAISE NOTICE '✓ Deleted % users from auth.users', v_deleted_users;
    
    -- ============================================
    -- STEP 8: Ensure admin has super_admin role
    -- ============================================
    RAISE NOTICE '';
    RAISE NOTICE '--- Ensuring admin privileges ---';
    
    BEGIN
        -- Delete any other admin users first
        DELETE FROM admin_users WHERE user_id != v_admin_user_id;
        
        -- Ensure victor.jfaria@gmail.com is super_admin
        INSERT INTO admin_users (user_id, role, permissions)
        VALUES (v_admin_user_id, 'super_admin', '{"all": true}')
        ON CONFLICT (user_id) 
        DO UPDATE SET 
            role = 'super_admin', 
            permissions = '{"all": true}';
        
        RAISE NOTICE '✓ Confirmed % as super_admin', v_admin_email;
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ admin_users table does not exist - admin system not installed';
    END;
    
    -- ============================================
    -- STEP 9: Ensure admin has a trial subscription
    -- ============================================
    BEGIN
        DECLARE
            v_trial_plan_id UUID;
        BEGIN
            SELECT id INTO v_trial_plan_id FROM subscription_plans WHERE name = 'trial' LIMIT 1;
            
            IF v_trial_plan_id IS NOT NULL THEN
                INSERT INTO subscriptions (organization_id, plan_id, status, trial_ends_at)
                VALUES (v_admin_org_id, v_trial_plan_id, 'trial', CURRENT_DATE + INTERVAL '365 days')
                ON CONFLICT (organization_id) 
                DO UPDATE SET 
                    status = 'trial',
                    trial_ends_at = CURRENT_DATE + INTERVAL '365 days';
                
                RAISE NOTICE '✓ Ensured admin organization has trial subscription';
            ELSE
                RAISE NOTICE '○ subscription_plans not found - skipping subscription setup';
            END IF;
        END;
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '○ subscriptions table does not exist - skipping subscription setup';
    END;
    
    -- ============================================
    -- FINAL SUMMARY
    -- ============================================
    RAISE NOTICE '';
    RAISE NOTICE '══════════════════════════════════════════════════════════';
    RAISE NOTICE 'RESET COMPLETE! ✅';
    RAISE NOTICE '══════════════════════════════════════════════════════════';
    RAISE NOTICE 'Remaining user: %', v_admin_email;
    RAISE NOTICE 'User ID: %', v_admin_user_id;
    RAISE NOTICE 'Organization ID: %', v_admin_org_id;
    RAISE NOTICE 'Deleted users: %', v_deleted_users;
    RAISE NOTICE 'Deleted organizations: %', v_deleted_orgs;
    RAISE NOTICE '══════════════════════════════════════════════════════════';
    
END $$;
