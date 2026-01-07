-- ============================================
-- SUPER ADMIN SYSTEM - Database Migration
-- Chapa & Receitas MZ
-- Execute this in Supabase SQL Editor
-- ============================================

-- 1. ADMIN USERS TABLE
CREATE TABLE IF NOT EXISTS admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'admin', -- 'super_admin', 'admin', 'support'
    permissions JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id)
);

-- 2. SUBSCRIPTION PLANS TABLE
CREATE TABLE IF NOT EXISTS subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,           -- 'trial', 'starter', 'pro', 'enterprise'
    display_name TEXT NOT NULL,          -- 'Teste Grátis', 'Starter', 'Pro', etc
    price_monthly NUMERIC(12,2) DEFAULT 0,
    price_yearly NUMERIC(12,2) DEFAULT 0,
    max_vehicles INTEGER DEFAULT 1,
    max_drivers INTEGER DEFAULT 1,
    max_users INTEGER DEFAULT 1,
    features JSONB DEFAULT '[]',
    active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. SUBSCRIPTIONS TABLE (Organization Subscriptions)
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES subscription_plans(id),
    status TEXT DEFAULT 'trial', -- 'active', 'past_due', 'canceled', 'trial'
    billing_cycle TEXT DEFAULT 'monthly', -- 'monthly', 'yearly'
    current_period_start DATE NOT NULL DEFAULT CURRENT_DATE,
    current_period_end DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '30 days'),
    trial_ends_at DATE DEFAULT (CURRENT_DATE + INTERVAL '14 days'),
    canceled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(organization_id)
);

-- 4. PAYMENTS TABLE
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id),
    amount NUMERIC(12,2) NOT NULL,
    currency TEXT DEFAULT 'MZN',
    status TEXT DEFAULT 'pending', -- 'pending', 'completed', 'failed', 'refunded'
    payment_method TEXT,           -- 'mpesa', 'bank_transfer', 'card'
    payment_reference TEXT,        -- Transaction ID from payment provider
    phone_number TEXT,             -- For M-Pesa payments
    notes TEXT,
    paid_at TIMESTAMPTZ,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. SYSTEM LOGS TABLE (Audit Trail)
CREATE TABLE IF NOT EXISTS system_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_user_id UUID REFERENCES admin_users(id),
    user_id UUID REFERENCES auth.users(id), -- Admin's user_id for easier lookup
    action TEXT NOT NULL,          -- 'create', 'update', 'delete', 'login', 'impersonate'
    entity_type TEXT NOT NULL,     -- 'organization', 'user', 'subscription', 'payment'
    entity_id UUID,
    details JSONB,
    ip_address TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- UPDATE ORGANIZATIONS TABLE
-- ============================================

-- Add new columns to organizations (if not exist)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organizations' AND column_name = 'email') THEN
        ALTER TABLE organizations ADD COLUMN email TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organizations' AND column_name = 'phone') THEN
        ALTER TABLE organizations ADD COLUMN phone TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organizations' AND column_name = 'status') THEN
        ALTER TABLE organizations ADD COLUMN status TEXT DEFAULT 'active';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organizations' AND column_name = 'notes') THEN
        ALTER TABLE organizations ADD COLUMN notes TEXT;
    END IF;
END $$;

-- ============================================
-- INSERT DEFAULT SUBSCRIPTION PLANS
-- ============================================

INSERT INTO subscription_plans (name, display_name, price_monthly, price_yearly, max_vehicles, max_drivers, max_users, features, sort_order) VALUES
    ('trial', 'Teste Grátis', 0, 0, 2, 2, 1, '["dashboard", "deliveries", "basic_reports"]', 0),
    ('starter', 'Starter', 1500, 15000, 5, 5, 2, '["dashboard", "deliveries", "reports", "calendar", "notifications"]', 1),
    ('pro', 'Profissional', 3500, 35000, 15, 15, 5, '["dashboard", "deliveries", "reports", "calendar", "notifications", "maintenance", "documents", "advanced_reports"]', 2),
    ('enterprise', 'Empresarial', 7500, 75000, 999, 999, 20, '["all_features", "priority_support", "custom_reports", "api_access"]', 3)
ON CONFLICT (name) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    price_monthly = EXCLUDED.price_monthly,
    price_yearly = EXCLUDED.price_yearly,
    max_vehicles = EXCLUDED.max_vehicles,
    max_drivers = EXCLUDED.max_drivers,
    max_users = EXCLUDED.max_users,
    features = EXCLUDED.features,
    sort_order = EXCLUDED.sort_order;

-- ============================================
-- INSERT INITIAL SUPER ADMIN
-- ============================================

-- First, get the user_id for victor.jfaria@gmail.com and insert as super_admin
DO $$
DECLARE
    admin_user_id UUID;
BEGIN
    SELECT id INTO admin_user_id FROM auth.users WHERE email = 'victor.jfaria@gmail.com';
    
    IF admin_user_id IS NOT NULL THEN
        INSERT INTO admin_users (user_id, role, permissions)
        VALUES (admin_user_id, 'super_admin', '{"all": true}')
        ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin', permissions = '{"all": true}';
    END IF;
END $$;

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================

-- Enable RLS on new tables
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_logs ENABLE ROW LEVEL SECURITY;

-- Admin users can only be seen by admins
CREATE POLICY "Admins can view admin_users" ON admin_users
    FOR SELECT USING (
        auth.uid() IN (SELECT user_id FROM admin_users)
    );

CREATE POLICY "Super admins can manage admin_users" ON admin_users
    FOR ALL USING (
        auth.uid() IN (SELECT user_id FROM admin_users WHERE role = 'super_admin')
    );

-- Subscription plans can be read by anyone, managed by admins
CREATE POLICY "Anyone can view active plans" ON subscription_plans
    FOR SELECT USING (active = true);

CREATE POLICY "Admins can manage plans" ON subscription_plans
    FOR ALL USING (
        auth.uid() IN (SELECT user_id FROM admin_users)
    );

-- Subscriptions - orgs see their own, admins see all
CREATE POLICY "Users can view own subscription" ON subscriptions
    FOR SELECT USING (
        organization_id IN (
            SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Admins can manage all subscriptions" ON subscriptions
    FOR ALL USING (
        auth.uid() IN (SELECT user_id FROM admin_users)
    );

-- Payments - orgs see their own, admins see all
CREATE POLICY "Users can view own payments" ON payments
    FOR SELECT USING (
        organization_id IN (
            SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Admins can manage all payments" ON payments
    FOR ALL USING (
        auth.uid() IN (SELECT user_id FROM admin_users)
    );

-- System logs - only admins
CREATE POLICY "Only admins can view logs" ON system_logs
    FOR SELECT USING (
        auth.uid() IN (SELECT user_id FROM admin_users)
    );

CREATE POLICY "Only admins can insert logs" ON system_logs
    FOR INSERT WITH CHECK (
        auth.uid() IN (SELECT user_id FROM admin_users)
    );

-- ============================================
-- HELPER FUNCTION: Check if user is admin
-- ============================================

CREATE OR REPLACE FUNCTION is_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM admin_users WHERE user_id = check_user_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_super_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM admin_users WHERE user_id = check_user_id AND role = 'super_admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- TRIGGER: Auto-create trial subscription for new organizations
-- ============================================

CREATE OR REPLACE FUNCTION create_trial_subscription()
RETURNS TRIGGER AS $$
DECLARE
    trial_plan_id UUID;
BEGIN
    SELECT id INTO trial_plan_id FROM subscription_plans WHERE name = 'trial' LIMIT 1;
    
    IF trial_plan_id IS NOT NULL THEN
        INSERT INTO subscriptions (organization_id, plan_id, status, trial_ends_at)
        VALUES (NEW.id, trial_plan_id, 'trial', CURRENT_DATE + INTERVAL '14 days');
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_create_trial_subscription ON organizations;
CREATE TRIGGER trigger_create_trial_subscription
AFTER INSERT ON organizations
FOR EACH ROW
EXECUTE FUNCTION create_trial_subscription();

-- ============================================
-- END OF MIGRATION
-- ============================================
