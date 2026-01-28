-- Fix recursion in RLS policies by using SECURITY DEFINER functions

-- 1. Create helper functions that bypass RLS
CREATE OR REPLACE FUNCTION public.check_is_org_member(org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM organization_members 
    WHERE organization_id = org_id 
    AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.check_is_org_admin(org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM organization_members 
    WHERE organization_id = org_id 
    AND user_id = auth.uid() 
    AND role = 'admin'
  );
$$;

-- 2. Drop the problematic recursive policy
DROP POLICY IF EXISTS "Admins can manage org members" ON organization_members;

-- 3. Create simplified safe policies using the functions

-- READ policy: Users can see members of organizations they belong to
DROP POLICY IF EXISTS "View members" ON organization_members;
CREATE POLICY "View members" ON organization_members
FOR SELECT
USING (
    check_is_org_member(organization_id)
);

-- WRITE policy: Only admins can add/update/remove members
DROP POLICY IF EXISTS "Manage members" ON organization_members;
CREATE POLICY "Manage members" ON organization_members
FOR ALL
USING (
    check_is_org_admin(organization_id)
);

-- Note: This replaces the previous logic entirely to ensure safety
