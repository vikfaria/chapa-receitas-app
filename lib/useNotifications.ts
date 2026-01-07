import { useEffect, useState, useCallback, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import {
    registerForPushNotificationsAsync,
    scheduleDailyReminder,
    scheduleDocumentExpiryAlert,
    scheduleMaintenanceAlert,
    cancelAllNotifications,
    getScheduledNotifications,
    addNotificationReceivedListener,
    addNotificationResponseListener,
} from './notifications';
import { useSettings } from './settings';

/**
 * Hook para gerenciamento de notificações push.
 * 
 * Uso básico:
 * const { isRegistered, syncNotifications } = useNotifications();
 * 
 * Para sincronizar alertas de manutenção e documentos, passe os dados:
 * syncNotifications(maintenanceAlerts, expiringDocuments);
 */
export function useNotifications() {
    const [pushToken, setPushToken] = useState<string | null>(null);
    const [isRegistered, setIsRegistered] = useState(false);
    const [scheduledCount, setScheduledCount] = useState(0);

    const notificationListener = useRef<Notifications.EventSubscription>();
    const responseListener = useRef<Notifications.EventSubscription>();

    const { notifications } = useSettings();

    // Registar para push notifications
    const register = useCallback(async () => {
        const token = await registerForPushNotificationsAsync();
        if (token) {
            setPushToken(token);
            setIsRegistered(true);
        }
        return token;
    }, []);

    // Sincronizar alertas com notificações agendadas
    // Aceita dados opcionais de manutenção e documentos
    const syncNotifications = useCallback(async (
        maintenanceAlerts?: Array<{
            description?: string;
            maintenance_type: string;
            vehicle?: { plate: string };
            next_due_date?: string;
            daysUntil: number;
            status: string;
        }>,
        expiringDocuments?: Array<{
            document_name: string;
            vehicle?: { plate: string };
            expiry_date: string;
            daysUntil: number;
            status: string;
        }>
    ) => {
        // Cancelar todas as notificações existentes primeiro
        await cancelAllNotifications();

        let count = 0;

        // Agendar lembrete diário se activado
        if (notifications.dailyReminder) {
            const [hours, minutes] = notifications.dailyReminderTime.split(':').map(Number);
            await scheduleDailyReminder(hours || 18, minutes || 0);
            count++;
        }

        // Agendar alertas de manutenção
        if (notifications.maintenanceAlert && maintenanceAlerts) {
            for (const alert of maintenanceAlerts) {
                if (alert.next_due_date && alert.status !== 'ok') {
                    await scheduleMaintenanceAlert(
                        alert.description || alert.maintenance_type,
                        alert.vehicle?.plate || 'N/A',
                        new Date(alert.next_due_date),
                        alert.daysUntil
                    );
                    count++;
                }
            }
        }

        // Agendar alertas de documentos
        if (notifications.documentExpiry && expiringDocuments) {
            const expiring = expiringDocuments.filter(d => d.status === 'danger' || d.status === 'warning');

            for (const doc of expiring) {
                await scheduleDocumentExpiryAlert(
                    doc.document_name,
                    doc.vehicle?.plate || 'N/A',
                    new Date(doc.expiry_date),
                    doc.daysUntil
                );
                count++;
            }
        }

        setScheduledCount(count);
    }, [notifications]);

    // Verificar notificações agendadas
    const checkScheduled = useCallback(async () => {
        const scheduled = await getScheduledNotifications();
        setScheduledCount(scheduled.length);
        return scheduled;
    }, []);

    // Setup listeners
    useEffect(() => {
        // Listener para notificações recebidas em foreground
        notificationListener.current = addNotificationReceivedListener(notification => {
            // Silent - notification received
        });

        // Listener para interacção do utilizador com a notificação
        responseListener.current = addNotificationResponseListener(response => {
            // Aqui pode-se navegar para uma tela específica baseado no tipo
        });

        return () => {
            notificationListener.current?.remove();
            responseListener.current?.remove();
        };
    }, []);

    // Auto-registar ao carregar
    useEffect(() => {
        register();
    }, [register]);

    return {
        pushToken,
        isRegistered,
        scheduledCount,
        register,
        syncNotifications,
        checkScheduled,
    };
}
