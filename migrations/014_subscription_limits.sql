-- Migration: Subscription Limits Support
-- Add billing cycle and scheduled changes for upgrade/downgrade

-- Add billing cycle column
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS billing_cycle TEXT DEFAULT 'monthly';
-- Values: 'monthly', 'quarterly', 'yearly'

-- Add scheduled plan change columns (for downgrade at end of period)
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS scheduled_plan TEXT;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS scheduled_change_at TIMESTAMPTZ;

-- Create index for scheduled changes (useful for cron job)
CREATE INDEX IF NOT EXISTS idx_subscriptions_scheduled_change 
ON subscriptions (scheduled_change_at) 
WHERE scheduled_change_at IS NOT NULL;

-- Comment for documentation
COMMENT ON COLUMN subscriptions.billing_cycle IS 'Billing frequency: monthly, quarterly, yearly';
COMMENT ON COLUMN subscriptions.scheduled_plan IS 'Plan to switch to at end of current period (for downgrades)';
COMMENT ON COLUMN subscriptions.scheduled_change_at IS 'When to apply the scheduled plan change';
