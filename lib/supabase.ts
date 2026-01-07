import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';

// Credenciais do Supabase - Chapa & Receitas MZ (NOVO PROJECTO)
const SUPABASE_URL = 'https://frsjyejykmucfoxqwozc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZyc2p5ZWp5a211Y2ZveHF3b3pjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5MzI4MTksImV4cCI6MjA4MTUwODgxOX0.GPAvydmM2BcUl9gEuo0ZldJuJwOpziAB7CPUYO7ZGXQ';

// Storage adapter que funciona em todas as plataformas
const getStorage = () => {
    if (Platform.OS === 'web') {
        // Para web, usar localStorage
        return {
            getItem: (key: string) => {
                if (typeof window !== 'undefined') {
                    return Promise.resolve(window.localStorage.getItem(key));
                }
                return Promise.resolve(null);
            },
            setItem: (key: string, value: string) => {
                if (typeof window !== 'undefined') {
                    window.localStorage.setItem(key, value);
                }
                return Promise.resolve();
            },
            removeItem: (key: string) => {
                if (typeof window !== 'undefined') {
                    window.localStorage.removeItem(key);
                }
                return Promise.resolve();
            },
        };
    } else {
        // Para native, usar AsyncStorage
        const AsyncStorage = require('@react-native-async-storage/async-storage').default;
        return AsyncStorage;
    }
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        storage: getStorage(),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});

// Types baseados no modelo de dados
export interface Organization {
    id: string;
    name: string;
    slug: string;
    email: string;
    phone?: string;
    plan: 'trial' | 'starter' | 'pro' | 'enterprise';
    subscription_status: 'trialing' | 'active' | 'past_due' | 'canceled';
    max_vehicles: number;
    max_drivers: number;
    created_at: string;
}

export interface Vehicle {
    id: string;
    organization_id: string;
    plate: string;
    model?: string;
    status: 'active' | 'inactive' | 'maintenance';
    notes?: string;
    created_at: string;
}

export interface Driver {
    id: string;
    organization_id: string;
    name: string;
    phone?: string;
    license_number?: string;
    status: 'active' | 'inactive';
    notes?: string;
    created_at: string;
}


export interface Route {
    id: string;
    organization_id: string;
    name: string;
    origin: string;
    destination: string;
    distance_km?: number;
    default_daily_value?: number;
    notes?: string;
    active: boolean;
    created_at: string;
}

export interface Contract {
    id: string;
    organization_id: string;
    vehicle_id: string;
    driver_id: string;
    route_id?: string;
    daily_value: number;
    start_date: string;
    end_date?: string;
    active: boolean;
    created_at: string;
}


export interface Delivery {
    id: string;
    organization_id: string;
    contract_id?: string;
    vehicle_id: string;
    driver_id: string;
    date: string;
    expected_value: number;
    delivered_value: number;
    status: 'full' | 'partial' | 'missed' | 'maintenance' | 'pause';
    notes?: string;
    created_at: string;
}

export interface MaintenanceRecord {
    id: string;
    organization_id: string;
    vehicle_id: string;
    maintenance_type: 'preventive' | 'corrective';
    date: string;
    next_due_date?: string;
    description?: string;
    cost_total: number;
    created_at: string;
}

export interface VehicleDocument {
    id: string;
    organization_id: string;
    vehicle_id: string;
    document_type: string;
    document_name: string;
    expiry_date: string;
    cost?: number;
    created_at: string;
}
