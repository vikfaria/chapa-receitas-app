-- ============================================
-- PaySuite Integration Migration
-- Add PaySuite-specific fields to payments table
-- ============================================

-- Add PaySuite payment ID
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paysuite_id TEXT;

-- Add checkout URL for redirect
ALTER TABLE payments ADD COLUMN IF NOT EXISTS checkout_url TEXT;

-- Add payment method (mpesa, emola, manual, etc)
ALTER TABLE payments ADD COLUMN IF NOT EXISTS method TEXT DEFAULT 'manual';

-- Add payment reference from PaySuite
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paysuite_reference TEXT;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_payments_paysuite_id ON payments(paysuite_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- ============================================
-- END MIGRATION
-- ============================================
