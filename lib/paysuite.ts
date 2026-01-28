/**
 * PaySuite API Client
 * Integration with PaySuite for M-Pesa and Emola payments
 * Documentation: https://paysuite.tech/docs/
 */

// ============================================
// TYPES
// ============================================

export interface PaysuitePaymentRequest {
    amount: number;
    reference: string;
    description?: string;
    method?: 'mpesa' | 'emola' | 'credit_card';
    return_url?: string;
    callback_url?: string;
}

export interface PaysuitePaymentResponse {
    status: 'success' | 'error';
    message?: string;
    data?: {
        id: string;
        amount: number;
        reference: string;
        status: 'pending' | 'paid' | 'failed';
        checkout_url: string;
    };
}

export interface PaysuitePaymentStatus {
    status: 'success' | 'error';
    message?: string;
    data?: {
        id: string;
        amount: number;
        reference: string;
        status: 'pending' | 'paid' | 'failed';
        transaction?: {
            id: number;
            status: string;
            transaction_id: string;
            paid_at: string;
        };
    };
}

export interface PaysuiteWebhookPayload {
    event: 'payment.success' | 'payment.failed';
    data: {
        id: string;
        amount: number;
        reference: string;
        transaction?: {
            id: string;
            method: string;
            paid_at: string;
        };
        error?: string;
    };
    created_at: number;
    request_id: string;
}

// ============================================
// CONFIGURATION
// ============================================

// API Configuration - Token should be set via environment variable
const PAYSUITE_API_URL = 'https://paysuite.tech/api/v1';

// Get token from Expo Constants (app.json extra)
const getApiToken = (): string => {
    try {
        // Import Expo Constants dynamically to avoid issues in non-Expo environments
        const Constants = require('expo-constants').default;
        const token = Constants.expoConfig?.extra?.PAYSUITE_TOKEN ||
            process.env.EXPO_PUBLIC_PAYSUITE_TOKEN || '';
        if (!token) {
            console.warn('[PaySuite] API token not configured');
        }
        return token;
    } catch {
        // Fallback for non-Expo environments
        return process.env.EXPO_PUBLIC_PAYSUITE_TOKEN || '';
    }
};

// Webhook URL (Supabase Edge Function)
export const PAYSUITE_WEBHOOK_URL = 'https://frsjyejykmucfoxqwozc.supabase.co/functions/v1/paysuite-webhook';

// Return URL after payment completion (must be HTTPS for PaySuite)
// Note: PaySuite will redirect to this URL after payment, then we can use deep linking
export const PAYSUITE_RETURN_URL = 'https://frsjyejykmucfoxqwozc.supabase.co/functions/v1/paysuite-webhook?action=return';

// ============================================
// API CLIENT
// ============================================

/**
 * Create a new payment request with PaySuite
 * Returns a checkout URL where the user can complete the payment
 */
export async function createPayment(params: PaysuitePaymentRequest): Promise<PaysuitePaymentResponse> {
    const token = getApiToken();

    console.log('[PaySuite] ===== CRIANDO PAGAMENTO =====');
    console.log('[PaySuite] Token exists:', !!token);
    console.log('[PaySuite] Token length:', token?.length);
    console.log('[PaySuite] Token preview:', token ? `${token.substring(0, 10)}...${token.substring(token.length - 5)}` : 'EMPTY');
    console.log('[PaySuite] API URL:', PAYSUITE_API_URL);
    console.log('[PaySuite] Params:', JSON.stringify(params, null, 2));

    if (!token) {
        console.log('[PaySuite] ERRO: Token não configurado');
        return {
            status: 'error',
            message: 'PaySuite API token not configured',
        };
    }

    try {
        const requestBody = {
            amount: params.amount.toFixed(2),
            reference: params.reference,
            description: params.description || `Pagamento ${params.reference}`,
            method: params.method,
            return_url: params.return_url || PAYSUITE_RETURN_URL,
            callback_url: params.callback_url || PAYSUITE_WEBHOOK_URL,
        };

        console.log('[PaySuite] Request body:', JSON.stringify(requestBody, null, 2));
        console.log('[PaySuite] Enviando request...');

        const response = await fetch(`${PAYSUITE_API_URL}/payments`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify(requestBody),
        });

        console.log('[PaySuite] Response status:', response.status);
        console.log('[PaySuite] Response headers:', JSON.stringify(Object.fromEntries(response.headers.entries()), null, 2));

        const data = await response.json();
        console.log('[PaySuite] Response data:', JSON.stringify(data, null, 2));

        if (!response.ok) {
            console.log('[PaySuite] ERRO: Response not OK');
            return {
                status: 'error',
                message: data.message || `HTTP ${response.status}`,
            };
        }

        console.log('[PaySuite] Sucesso!');
        return data as PaysuitePaymentResponse;
    } catch (error: any) {
        console.error('[PaySuite] createPayment error:', error);
        console.error('[PaySuite] Error stack:', error.stack);
        return {
            status: 'error',
            message: error.message || 'Network error',
        };
    }
}

/**
 * Get the status of an existing payment request
 */
export async function getPaymentStatus(paymentId: string): Promise<PaysuitePaymentStatus> {
    const token = getApiToken();

    if (!token) {
        return {
            status: 'error',
            message: 'PaySuite API token not configured',
        };
    }

    try {
        const response = await fetch(`${PAYSUITE_API_URL}/payments/${paymentId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
        });

        const data = await response.json();

        if (!response.ok) {
            return {
                status: 'error',
                message: data.message || `HTTP ${response.status}`,
            };
        }

        return data as PaysuitePaymentStatus;
    } catch (error: any) {
        console.error('[PaySuite] getPaymentStatus error:', error);
        return {
            status: 'error',
            message: error.message || 'Network error',
        };
    }
}

/**
 * Verify webhook signature
 * Use this in your webhook handler to ensure authenticity
 */
export function verifyWebhookSignature(
    payload: string,
    signature: string,
    secret: string
): boolean {
    // In the webhook handler (Edge Function), use crypto.subtle or node crypto
    // This is a reference implementation
    try {
        const crypto = require('crypto');
        const calculatedSignature = crypto
            .createHmac('sha256', secret)
            .update(payload)
            .digest('hex');

        return crypto.timingSafeEqual(
            Buffer.from(signature),
            Buffer.from(calculatedSignature)
        );
    } catch {
        console.error('[PaySuite] Signature verification not available in this environment');
        return false;
    }
}

/**
 * Generate a unique payment reference
 * Format: CHAPA{ORG_ID_PREFIX}{PLAN}{TIMESTAMP} - only letters and numbers (PaySuite requirement)
 */
export function generatePaymentReference(organizationId: string, planId: string): string {
    const prefix = organizationId.substring(0, 8).toUpperCase().replace(/-/g, '');
    const planRef = planId.toUpperCase().replace(/-/g, '');
    const timestamp = Date.now().toString(36).toUpperCase();
    return `CHAPA${prefix}${planRef}${timestamp}`;
}

// ============================================
// PAYMENT METHOD HELPERS
// ============================================

export const PAYMENT_METHODS = [
    {
        id: 'mpesa' as const,
        name: 'M-Pesa',
        icon: 'mobile',
        color: '#ef4444',
        description: 'Pague com o seu número M-Pesa',
    },
    {
        id: 'emola' as const,
        name: 'e-Mola',
        icon: 'credit-card',
        color: '#f97316',
        description: 'Pague com a sua conta e-Mola',
    },
] as const;

export type PaymentMethod = typeof PAYMENT_METHODS[number]['id'];
