import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Configure como as notificações devem ser tratadas quando a app está em foreground
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

// Storage keys
const STORAGE_KEYS = {
    PUSH_TOKEN: '@chapa_push_token',
    NOTIFICATIONS_ENABLED: '@chapa_notifications_enabled',
};

// Tipos de notificação
export type NotificationType =
    | 'daily_reminder'
    | 'document_expiry'
    | 'maintenance_due'
    | 'debt_alert';

export interface ScheduledNotification {
    id: string;
    type: NotificationType;
    title: string;
    body: string;
    scheduledFor: Date;
}

/**
 * Registar para receber push notifications
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
    let token: string | null = null;

    // Verificar se é um dispositivo físico
    if (!Device.isDevice) {
        return null;
    }

    // Verificar plataforma
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'Chapa & Receitas',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#22c55e',
        });
    }

    // Verificar permissões existentes
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    // Pedir permissões se não existirem
    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        return null;
    }

    // Para notificações locais (agendadas), não precisamos de push token
    // Push tokens são apenas para notificações remotas enviadas por servidor

    // Tentar obter push token (opcional - só funciona em builds de produção)
    try {
        // Em Expo Go, não temos projectId válido, usamos apenas notificações locais
        const Constants = require('expo-constants').default;
        const projectId = Constants.expoConfig?.extra?.eas?.projectId;

        if (projectId) {
            const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
            token = tokenData.data;
            await AsyncStorage.setItem(STORAGE_KEYS.PUSH_TOKEN, token);
        } else {
            // Em Expo Go, continuamos com notificações locais
            token = 'local-only';
        }
    } catch (error: any) {
        // Em Expo Go, isto é esperado - continuamos com notificações locais
        token = 'local-only';
    }

    return token;
}

/**
 * Agendar notificação local
 */
export async function scheduleLocalNotification(
    title: string,
    body: string,
    trigger: Date | { hour: number; minute: number; repeats?: boolean },
    data?: Record<string, unknown>
): Promise<string> {
    let notificationTrigger: Notifications.NotificationTriggerInput;

    if (trigger instanceof Date) {
        // Notificação para uma data específica
        notificationTrigger = {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: trigger,
        };
    } else {
        // Notificação diária repetitiva
        notificationTrigger = {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: trigger.hour,
            minute: trigger.minute,
        };
    }

    const id = await Notifications.scheduleNotificationAsync({
        content: {
            title,
            body,
            data: data || {},
            sound: true,
            priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: notificationTrigger,
    });

    return id;
}

/**
 * Agendar lembrete diário
 */
export async function scheduleDailyReminder(hour: number, minute: number): Promise<string> {
    // Cancelar lembrete existente
    await cancelNotificationsByType('daily_reminder');

    return scheduleLocalNotification(
        '📋 Hora de registar entregas!',
        'Não te esqueças de registar as entregas de hoje.',
        { hour, minute, repeats: true },
        { type: 'daily_reminder' }
    );
}

/**
 * Agendar alerta de documento a expirar
 */
export async function scheduleDocumentExpiryAlert(
    documentName: string,
    vehiclePlate: string,
    expiryDate: Date,
    daysUntil: number
): Promise<string> {
    const alertDate = new Date(expiryDate);
    alertDate.setDate(alertDate.getDate() - 7); // 7 dias antes
    alertDate.setHours(9, 0, 0, 0); // Às 9h da manhã

    // Só agendar se a data do alerta ainda não passou
    if (alertDate <= new Date()) {
        alertDate.setTime(Date.now() + 60000); // Notificar imediatamente se já passou
    }

    return scheduleLocalNotification(
        `⚠️ Documento a expirar!`,
        `${documentName} da viatura ${vehiclePlate} expira em ${daysUntil} dias.`,
        alertDate,
        { type: 'document_expiry', vehiclePlate, documentName }
    );
}

/**
 * Agendar alerta de manutenção
 */
export async function scheduleMaintenanceAlert(
    description: string,
    vehiclePlate: string,
    dueDate: Date,
    daysUntil: number
): Promise<string> {
    const alertDate = new Date(dueDate);
    alertDate.setDate(alertDate.getDate() - 3); // 3 dias antes
    alertDate.setHours(10, 0, 0, 0); // Às 10h

    if (alertDate <= new Date()) {
        alertDate.setTime(Date.now() + 60000);
    }

    return scheduleLocalNotification(
        `🔧 Manutenção agendada!`,
        `${description} da viatura ${vehiclePlate} em ${daysUntil} dias.`,
        alertDate,
        { type: 'maintenance_due', vehiclePlate, description }
    );
}

/**
 * Enviar notificação imediata
 */
export async function sendImmediateNotification(
    title: string,
    body: string,
    data?: Record<string, unknown>
): Promise<string> {
    return Notifications.scheduleNotificationAsync({
        content: {
            title,
            body,
            data: data || {},
            sound: true,
        },
        trigger: null, // Imediato
    });
}

/**
 * Cancelar notificações por tipo
 */
export async function cancelNotificationsByType(type: NotificationType): Promise<void> {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();

    for (const notification of scheduled) {
        if (notification.content.data?.type === type) {
            await Notifications.cancelScheduledNotificationAsync(notification.identifier);
        }
    }
}

/**
 * Cancelar todas as notificações agendadas
 */
export async function cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Obter todas as notificações agendadas
 */
export async function getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    return Notifications.getAllScheduledNotificationsAsync();
}

/**
 * Listener para quando uma notificação é recebida (app em foreground)
 */
export function addNotificationReceivedListener(
    callback: (notification: Notifications.Notification) => void
): Notifications.EventSubscription {
    return Notifications.addNotificationReceivedListener(callback);
}

/**
 * Listener para quando o utilizador interage com uma notificação
 */
export function addNotificationResponseListener(
    callback: (response: Notifications.NotificationResponse) => void
): Notifications.EventSubscription {
    return Notifications.addNotificationResponseReceivedListener(callback);
}

/**
 * Obter contagem de badge
 */
export async function getBadgeCount(): Promise<number> {
    return Notifications.getBadgeCountAsync();
}

/**
 * Definir contagem de badge
 */
export async function setBadgeCount(count: number): Promise<void> {
    await Notifications.setBadgeCountAsync(count);
}
