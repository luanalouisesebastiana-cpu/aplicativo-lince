/**
 * Kiwify API integration utility.
 * Handles OAuth token generation and caching.
 * Server-side only — never import in client components.
 */

const KIWIFY_API_BASE = "https://public-api.kiwify.com";

let cachedToken: { access_token: string; expires_at: number } | null = null;

/**
 * Generate a Bearer token via Kiwify OAuth endpoint.
 * Token is cached in memory and refreshed automatically when expired.
 */
export async function getKiwifyToken(): Promise<string> {
    const now = Date.now();

    if (cachedToken && cachedToken.expires_at > now + 60_000) {
        return cachedToken.access_token;
    }

    const clientId = process.env.KIWIFY_CLIENT_ID;
    const clientSecret = process.env.KIWIFY_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        throw new Error("KIWIFY_CLIENT_ID and KIWIFY_CLIENT_SECRET must be set");
    }

    const res = await fetch(`${KIWIFY_API_BASE}/v1/oauth/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
        }),
    });

    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Kiwify OAuth failed (${res.status}): ${text}`);
    }

    const data = await res.json();
    cachedToken = {
        access_token: data.access_token,
        expires_at: now + (data.expires_in ?? 86400) * 1000,
    };

    return cachedToken.access_token;
}

/**
 * Get the default headers for Kiwify API requests.
 */
export async function getKiwifyHeaders(): Promise<Record<string, string>> {
    const token = await getKiwifyToken();
    const accountId = process.env.KIWIFY_ACCOUNT_ID;

    if (!accountId) {
        throw new Error("KIWIFY_ACCOUNT_ID must be set");
    }

    return {
        Authorization: `Bearer ${token}`,
        "x-kiwify-account-id": accountId,
        "Content-Type": "application/json",
    };
}
