-- Migration: Member Invites Support
-- Add columns for invite tracking and member status

-- Add status column
ALTER TABLE organization_members 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
-- Values: 'pending' (invited but not yet joined), 'active', 'removed'

-- Add invite tracking
ALTER TABLE organization_members 
ADD COLUMN IF NOT EXISTS invited_by UUID REFERENCES auth.users(id);

ALTER TABLE organization_members 
ADD COLUMN IF NOT EXISTS invited_at TIMESTAMPTZ DEFAULT NOW();

-- Email for pending invites (before user registers)
ALTER TABLE organization_members 
ADD COLUMN IF NOT EXISTS invited_email TEXT;

-- Update role default to 'member' (previously was just 'member')
-- Role values: 'admin', 'member'

-- Create index for email lookups (invite flow)
CREATE INDEX IF NOT EXISTS idx_organization_members_email 
ON organization_members (invited_email) 
WHERE invited_email IS NOT NULL;

-- RLS policy to allow admins to manage members
CREATE POLICY "Admins can manage org members" ON organization_members
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM organization_members om
        WHERE om.organization_id = organization_members.organization_id
        AND om.user_id = auth.uid()
        AND om.role = 'admin'
    )
);

-- Comments
COMMENT ON COLUMN organization_members.status IS 'Member status: pending (invited), active, removed';
COMMENT ON COLUMN organization_members.invited_email IS 'Email for pending invites before user registers';
