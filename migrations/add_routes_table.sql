-- Migration: Add Routes Table
-- Description: Creates the routes table for managing delivery routes with RLS policies

-- Create routes table
CREATE TABLE IF NOT EXISTS public.routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    origin TEXT NOT NULL,
    destination TEXT NOT NULL,
    distance_km NUMERIC(10,2),
    default_daily_value NUMERIC(10,2),
    notes TEXT,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_routes_organization_id ON public.routes(organization_id);
CREATE INDEX IF NOT EXISTS idx_routes_active ON public.routes(active);
CREATE INDEX IF NOT EXISTS idx_routes_name ON public.routes(name);

-- Add RLS policies
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view routes from their organization
CREATE POLICY "Users can view routes from their organization"
ON public.routes
FOR SELECT
USING (
    organization_id IN (
        SELECT organization_id 
        FROM public.organization_members 
        WHERE user_id = auth.uid()
    )
);

-- Policy: Users can insert routes in their organization
CREATE POLICY "Users can insert routes in their organization"
ON public.routes
FOR INSERT
WITH CHECK (
    organization_id IN (
        SELECT organization_id 
        FROM public.organization_members 
        WHERE user_id = auth.uid()
    )
);

-- Policy: Users can update routes in their organization
CREATE POLICY "Users can update routes in their organization"
ON public.routes
FOR UPDATE
USING (
    organization_id IN (
        SELECT organization_id 
        FROM public.organization_members 
        WHERE user_id = auth.uid()
    )
);

-- Policy: Users can delete routes in their organization
CREATE POLICY "Users can delete routes in their organization"
ON public.routes
FOR DELETE
USING (
    organization_id IN (
        SELECT organization_id 
        FROM public.organization_members 
        WHERE user_id = auth.uid()
    )
);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_routes_updated_at
    BEFORE UPDATE ON public.routes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Add comment to table
COMMENT ON TABLE public.routes IS 'Delivery routes for vehicles and contracts';
