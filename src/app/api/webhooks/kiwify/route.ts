import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/**
 * POST /api/webhooks/kiwify
 *
 * Receives webhook events from Kiwify when a purchase is approved.
 * Updates the user's premium status in Supabase.
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        // Kiwify sends different event types — we only care about approved orders
        const eventType =
            body.order_status || body.subscription_status || "";

        if (
            eventType !== "paid" &&
            eventType !== "approved" &&
            body.order_status !== "paid"
        ) {
            // Acknowledge but ignore non-purchase events
            return NextResponse.json(
                { received: true, action: "ignored", reason: "not a paid event" },
                { status: 200 }
            );
        }

        // Extract customer info from webhook payload
        const customerEmail =
            body.Customer?.email ||
            body.customer?.email ||
            body.buyer?.email ||
            null;

        const productName =
            body.Product?.name ||
            body.product?.name ||
            body.product_name ||
            "Lince Premium";

        const orderId =
            body.order_id ||
            body.subscription_id ||
            body.transaction_id ||
            "unknown";

        if (!customerEmail) {
            console.error("[Kiwify Webhook] No customer email found in payload:", JSON.stringify(body).slice(0, 500));
            return NextResponse.json(
                { error: "No customer email in payload" },
                { status: 400 }
            );
        }

        // Determine plan duration based on product name/price
        const amount = body.Commissions?.charge_amount || body.purchase?.value || 0;
        const isAnnual =
            productName.toLowerCase().includes("anual") ||
            amount >= 14700;

        const expiresAt = new Date();
        if (isAnnual) {
            expiresAt.setFullYear(expiresAt.getFullYear() + 1);
        } else {
            expiresAt.setMonth(expiresAt.getMonth() + 1);
        }

        // Save premium status to Supabase
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_ANON_KEY;

        if (supabaseUrl && supabaseKey) {
            const supabase = createClient(supabaseUrl, supabaseKey);

            // Upsert subscription record
            const { error } = await supabase
                .from("subscriptions")
                .upsert(
                    {
                        email: customerEmail.toLowerCase(),
                        plan: isAnnual ? "anual" : "mensal",
                        status: "active",
                        kiwify_order_id: orderId,
                        product_name: productName,
                        expires_at: expiresAt.toISOString(),
                        updated_at: new Date().toISOString(),
                    },
                    { onConflict: "email" }
                );

            if (error) {
                console.error("[Kiwify Webhook] Supabase upsert error:", error);
                // Still return 200 to acknowledge receipt (avoid retries for DB issues)
            } else {
                console.info(`[Kiwify Webhook] Premium activated for ${customerEmail} (${isAnnual ? "anual" : "mensal"}) until ${expiresAt.toISOString()}`);
            }
        } else {
            console.warn("[Kiwify Webhook] Supabase not configured, skipping DB update");
        }

        return NextResponse.json({
            received: true,
            action: "premium_activated",
            email: customerEmail,
            plan: isAnnual ? "anual" : "mensal",
            expires_at: expiresAt.toISOString(),
        });
    } catch (err) {
        console.error("[Kiwify Webhook] Error processing webhook:", err);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
