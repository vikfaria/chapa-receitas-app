// PaySuite Webhook Handler for Supabase Edge Functions
// Receives payment notifications from PaySuite and updates payment/subscription status

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Environment variables (set in Supabase dashboard)
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const PAYSUITE_WEBHOOK_SECRET = Deno.env.get('PAYSUITE_WEBHOOK_SECRET') || '';

interface PaysuiteWebhookPayload {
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

// Verify webhook signature
async function verifySignature(payload: string, signature: string, secret: string): Promise<boolean> {
    if (!secret) {
        console.warn('PAYSUITE_WEBHOOK_SECRET not set - skipping signature verification');
        return true; // Allow in development
    }

    try {
        const encoder = new TextEncoder();
        const key = await crypto.subtle.importKey(
            'raw',
            encoder.encode(secret),
            { name: 'HMAC', hash: 'SHA-256' },
            false,
            ['sign']
        );

        const signatureBytes = await crypto.subtle.sign(
            'HMAC',
            key,
            encoder.encode(payload)
        );

        const calculatedSignature = Array.from(new Uint8Array(signatureBytes))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');

        return calculatedSignature === signature;
    } catch (error) {
        console.error('Signature verification error:', error);
        return false;
    }
}

Deno.serve(async (req) => {
    const url = new URL(req.url);
    const action = url.searchParams.get('action');
    const status = url.searchParams.get('status');

    // Handle GET request for return URL (user redirect after payment)
    if (req.method === 'GET' && action === 'return') {
        console.log('Payment return redirect, status:', status);

        const isSuccess = status !== 'failed';

        // Generate appropriate HTML based on payment status
        const html = isSuccess ? `
<!DOCTYPE html>
<html lang="pt">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pagamento Processado</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .container {
            background: white;
            border-radius: 24px;
            padding: 40px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
            max-width: 400px;
        }
        .icon {
            width: 80px;
            height: 80px;
            background: #22c55e;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 24px;
        }
        .icon svg { width: 40px; height: 40px; fill: white; }
        h1 { color: #111827; font-size: 24px; margin-bottom: 12px; }
        p { color: #6b7280; font-size: 16px; margin-bottom: 24px; }
        .btn {
            display: inline-block;
            background: #22c55e;
            color: white;
            padding: 16px 32px;
            border-radius: 12px;
            text-decoration: none;
            font-weight: 600;
            font-size: 16px;
            transition: transform 0.2s, box-shadow 0.2s;
        }
        .btn:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(34,197,94,0.4); }
        .note { color: #9ca3af; font-size: 14px; margin-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="icon">
            <svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
        </div>
        <h1>Pagamento Processado!</h1>
        <p>O seu pagamento foi processado com sucesso. A subscrição será activada em breve.</p>
        <a href="chapareceitasapp://payment/complete?status=success" class="btn">Voltar à App</a>
        <p class="note">Se o botão não funcionar, abra a app manualmente.</p>
    </div>
</body>
</html>` : `
<!DOCTYPE html>
<html lang="pt">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pagamento Falhado</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #fef2f2 0%, #fecaca 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .container {
            background: white;
            border-radius: 24px;
            padding: 40px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
            max-width: 400px;
        }
        .icon {
            width: 80px;
            height: 80px;
            background: #ef4444;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 24px;
        }
        .icon svg { width: 40px; height: 40px; fill: white; }
        h1 { color: #111827; font-size: 24px; margin-bottom: 12px; }
        p { color: #6b7280; font-size: 16px; margin-bottom: 24px; }
        .btn {
            display: inline-block;
            background: #6b7280;
            color: white;
            padding: 16px 32px;
            border-radius: 12px;
            text-decoration: none;
            font-weight: 600;
            font-size: 16px;
            transition: transform 0.2s, box-shadow 0.2s;
        }
        .btn:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(107,114,128,0.4); }
        .note { color: #9ca3af; font-size: 14px; margin-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="icon">
            <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        </div>
        <h1>Pagamento Falhado</h1>
        <p>Não foi possível processar o seu pagamento. Por favor, tente novamente ou escolha outro método de pagamento.</p>
        <a href="chapareceitasapp://payment/complete?status=failed" class="btn">Voltar à App</a>
        <p class="note">Pode tentar novamente na secção de Facturação.</p>
    </div>
</body>
</html>`;

        return new Response(html, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
    }

    // Only accept POST requests for webhooks
    if (req.method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Method not allowed' }), {
            status: 405,
            headers: { 'Content-Type': 'application/json' },
        });
    }


    try {
        const payload = await req.text();
        const signature = req.headers.get('X-Webhook-Signature') || '';

        // Verify signature
        const isValid = await verifySignature(payload, signature, PAYSUITE_WEBHOOK_SECRET);
        if (!isValid) {
            console.error('Invalid webhook signature');
            return new Response(JSON.stringify({ error: 'Invalid signature' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // Parse payload
        const webhookData: PaysuiteWebhookPayload = JSON.parse(payload);
        console.log('Received webhook:', webhookData.event, webhookData.data.id);

        // Initialize Supabase client with service role (bypasses RLS)
        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

        // Find the payment by paysuite_id
        const { data: payment, error: findError } = await supabase
            .from('payments')
            .select('*, organization:organizations(id)')
            .eq('paysuite_id', webhookData.data.id)
            .single();

        if (findError || !payment) {
            console.error('Payment not found:', webhookData.data.id);
            return new Response(JSON.stringify({ error: 'Payment not found' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // Handle different events
        if (webhookData.event === 'payment.success') {
            // Update payment status
            const { error: updateError } = await supabase
                .from('payments')
                .update({
                    status: 'completed',
                    paid_at: webhookData.data.transaction?.paid_at || new Date().toISOString(),
                    paysuite_reference: webhookData.data.transaction?.id,
                })
                .eq('id', payment.id);

            if (updateError) {
                console.error('Error updating payment:', updateError);
                throw updateError;
            }

            // Parse plan from payment reference (format: CHAPA{ORG}{PLAN}{CYCLE}{TIMESTAMP})
            // Example: CHAPA1CF94D19BASICOMONTHLYMKH4ZG04
            const reference = webhookData.data.reference || payment.reference || '';
            console.log('Parsing plan from reference:', reference);

            // Extract plan name from reference
            let planName = 'basico'; // default
            let cycleDays = 30; // default monthly

            if (reference.toLowerCase().includes('profissional')) {
                planName = 'profissional';
            } else if (reference.toLowerCase().includes('frota')) {
                planName = 'frota';
            } else if (reference.toLowerCase().includes('empresa')) {
                planName = 'empresa';
            } else if (reference.toLowerCase().includes('basico')) {
                planName = 'basico';
            }

            // Determine billing cycle
            if (reference.toLowerCase().includes('yearly') || reference.toLowerCase().includes('anual')) {
                cycleDays = 365;
            } else if (reference.toLowerCase().includes('quarterly') || reference.toLowerCase().includes('trimestral')) {
                cycleDays = 90;
            }

            console.log('Detected plan:', planName, 'Cycle days:', cycleDays);

            // Get the plan ID from subscription_plans table
            const { data: planData } = await supabase
                .from('subscription_plans')
                .select('id')
                .eq('name', planName)
                .single();

            console.log('Found plan in DB:', planData);

            // Activate the subscription with the correct plan
            if (payment.subscription_id) {
                const updateData: any = {
                    status: 'active',
                    current_period_start: new Date().toISOString(),
                    current_period_end: new Date(Date.now() + cycleDays * 24 * 60 * 60 * 1000).toISOString(),
                    trial_ends_at: null, // Clear trial since now paid
                };

                // Also update plan_id if we found the plan
                if (planData?.id) {
                    updateData.plan_id = planData.id;
                }

                console.log('Updating subscription:', payment.subscription_id, 'with:', updateData);

                const { error: subError } = await supabase
                    .from('subscriptions')
                    .update(updateData)
                    .eq('id', payment.subscription_id);

                if (subError) {
                    console.error('Error activating subscription:', subError);
                } else {
                    console.log('Subscription activated successfully!');
                }
            }

            // Log the successful payment
            await supabase.from('system_logs').insert({
                action: 'payment_completed',
                entity_type: 'payment',
                entity_id: payment.id,
                details: {
                    paysuite_id: webhookData.data.id,
                    amount: webhookData.data.amount,
                    method: webhookData.data.transaction?.method,
                },
            });

            console.log('Payment completed successfully:', payment.id);

        } else if (webhookData.event === 'payment.failed') {
            // Update payment status
            const { error: updateError } = await supabase
                .from('payments')
                .update({
                    status: 'failed',
                    notes: webhookData.data.error || 'Payment failed',
                })
                .eq('id', payment.id);

            if (updateError) {
                console.error('Error updating payment:', updateError);
                throw updateError;
            }

            // Log the failed payment
            await supabase.from('system_logs').insert({
                action: 'payment_failed',
                entity_type: 'payment',
                entity_id: payment.id,
                details: {
                    paysuite_id: webhookData.data.id,
                    error: webhookData.data.error,
                },
            });

            console.log('Payment failed:', payment.id, webhookData.data.error);
        }

        return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });

    } catch (error) {
        console.error('Webhook error:', error);
        return new Response(JSON.stringify({ error: 'Internal server error' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
});
