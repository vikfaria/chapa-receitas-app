-- Migration 017: Fixes and Adjustments requested by user

-- 1. FIX TRIAL DURATION (Change from 14 to 7 days)
-- Update default value for future checks
ALTER TABLE subscriptions ALTER COLUMN trial_ends_at SET DEFAULT (CURRENT_DATE + INTERVAL '7 days');

-- Update the trigger function that handles new organization creation
CREATE OR REPLACE FUNCTION create_trial_subscription()
RETURNS TRIGGER AS $$
DECLARE
    trial_plan_id UUID;
BEGIN
    SELECT id INTO trial_plan_id FROM subscription_plans WHERE name = 'trial' LIMIT 1;
    
    IF trial_plan_id IS NOT NULL THEN
        INSERT INTO subscriptions (organization_id, plan_id, status, trial_ends_at)
        VALUES (NEW.id, trial_plan_id, 'trial', CURRENT_DATE + INTERVAL '7 days');
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. FIX PAYMENTS RLS (Solve "unauthenticated" error on payment creation)
-- Allow authenticated organization members to create payment records
DROP POLICY IF EXISTS "Org members can create payments" ON payments;

CREATE POLICY "Org members can create payments" ON payments
FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 
        FROM organization_members 
        WHERE organization_id = payments.organization_id 
        AND user_id = auth.uid()
    )
);

-- Note: Webhook updates use service_role so they bypass RLS.
