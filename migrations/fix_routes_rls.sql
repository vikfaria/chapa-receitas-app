-- Fix RLS policies for routes table
-- Run this in Supabase SQL Editor

-- First, drop existing policies
DROP POLICY IF EXISTS "Users can view routes from their organization" ON public.routes;
DROP POLICY IF EXISTS "Users can insert routes in their organization" ON public.routes;
DROP POLICY IF EXISTS "Users can update routes in their organization" ON public.routes;
DROP POLICY IF EXISTS "Users can delete routes in their organization" ON public.routes;

-- Create simpler, working policies
-- SELECT policy
CREATE POLICY "routes_select_policy" ON public.routes
FOR SELECT USING (
    organization_id IN (
        SELECT organization_id FROM public.organization_members 
        WHERE user_id = auth.uid()
    )
);

-- INSERT policy  
CREATE POLICY "routes_insert_policy" ON public.routes
FOR INSERT WITH CHECK (
    organization_id IN (
        SELECT organization_id FROM public.organization_members 
        WHERE user_id = auth.uid()
    )
);

-- UPDATE policy
CREATE POLICY "routes_update_policy" ON public.routes
FOR UPDATE USING (
    organization_id IN (
        SELECT organization_id FROM public.organization_members 
        WHERE user_id = auth.uid()
    )
);

-- DELETE policy
CREATE POLICY "routes_delete_policy" ON public.routes
FOR DELETE USING (
    organization_id IN (
        SELECT organization_id FROM public.organization_members 
        WHERE user_id = auth.uid()
    )
);

-- ALTERNATIVE: If policies still fail, temporarily disable RLS for testing
-- ALTER TABLE public.routes DISABLE ROW LEVEL SECURITY;
