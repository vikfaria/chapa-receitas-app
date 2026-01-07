import { useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { useOrganization } from './hooks';
import { useAuth } from './auth';

interface OrganizationProfile {
    id: string;
    name: string;
    phone?: string;
    email?: string;
    address?: string;
    currency: string;
    created_at: string;
}

interface NotificationSettings {
    dailyReminder: boolean;
    dailyReminderTime: string;
    documentExpiry: boolean;
    maintenanceAlert: boolean;
    debtAlert: boolean;
}

interface AppSettings {
    theme: 'light' | 'dark' | 'system';
    language: 'pt' | 'en';
    currency: string;
}

const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
    dailyReminder: true,
    dailyReminderTime: '18:00',
    documentExpiry: true,
    maintenanceAlert: true,
    debtAlert: true,
};

const DEFAULT_APP_SETTINGS: AppSettings = {
    theme: 'light',
    language: 'pt',
    currency: 'MZN',
};

const STORAGE_KEYS = {
    NOTIFICATIONS: '@chapa_notifications',
    APP_SETTINGS: '@chapa_app_settings',
};

export function useSettings() {
    const { organizationId } = useOrganization();
    const { user } = useAuth();
    const [organization, setOrganization] = useState<OrganizationProfile | null>(null);
    const [notifications, setNotifications] = useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
    const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
    const [loading, setLoading] = useState(true);

    // Load settings from AsyncStorage
    const loadLocalSettings = useCallback(async () => {
        try {
            const notifData = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
            if (notifData) {
                setNotifications({ ...DEFAULT_NOTIFICATION_SETTINGS, ...JSON.parse(notifData) });
            }

            const appData = await AsyncStorage.getItem(STORAGE_KEYS.APP_SETTINGS);
            if (appData) {
                setAppSettings({ ...DEFAULT_APP_SETTINGS, ...JSON.parse(appData) });
            }
        } catch (e) {
            console.error('Error loading settings:', e);
        }
    }, []);

    // Load organization profile
    const loadOrganization = useCallback(async () => {
        if (!organizationId) return;

        const { data, error } = await supabase
            .from('organizations')
            .select('*')
            .eq('id', organizationId)
            .single();

        if (!error && data) {
            setOrganization(data);
        }
    }, [organizationId]);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            await Promise.all([loadLocalSettings(), loadOrganization()]);
            setLoading(false);
        };
        load();
    }, [loadLocalSettings, loadOrganization]);

    // Update notification settings
    const updateNotifications = async (updates: Partial<NotificationSettings>): Promise<void> => {
        const newSettings = { ...notifications, ...updates };
        setNotifications(newSettings);
        await AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(newSettings));
    };

    // Update app settings
    const updateAppSettings = async (updates: Partial<AppSettings>) => {
        const newSettings = { ...appSettings, ...updates };
        setAppSettings(newSettings);
        await AsyncStorage.setItem(STORAGE_KEYS.APP_SETTINGS, JSON.stringify(newSettings));
        return true;
    };

    // Update organization profile
    const updateOrganization = async (updates: Partial<OrganizationProfile>) => {
        if (!organizationId) return { error: 'No organization' };

        const { data, error } = await supabase
            .from('organizations')
            .update(updates)
            .eq('id', organizationId)
            .select()
            .single();

        if (!error && data) {
            setOrganization(data);
        }
        return { data, error };
    };

    return {
        organization,
        notifications,
        appSettings,
        loading,
        user,
        updateNotifications,
        updateAppSettings,
        updateOrganization,
        loadOrganization,
    };
}
