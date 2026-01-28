-- Migration 019: Add missing columns to payments table
-- Fixes: "Could not find the 'reference' column of 'payments' in the schema cache"

-- Add missing columns for PaySuite integration
ALTER TABLE payments ADD COLUMN IF NOT EXISTS reference TEXT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paysuite_id TEXT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paysuite_checkout_url TEXT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(reference);
CREATE INDEX IF NOT EXISTS idx_payments_paysuite_id ON payments(paysuite_id);

-- Verify columns added:
-- SELECT column_name FROM information_schema.columns WHERE table_name = 'payments';
