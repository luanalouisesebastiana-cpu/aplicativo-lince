"use client";

import { useState, useEffect } from "react";

export function useBiometrics() {
    const [isAvailable, setIsAvailable] = useState(false);

    useEffect(() => {
        if (typeof window !== "undefined" && window.PublicKeyCredential) {
            PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
                .then(setIsAvailable)
                .catch(() => setIsAvailable(false));
        }
    }, []);

    const authenticate = async (): Promise<boolean> => {
        try {
            if (!window.PublicKeyCredential) return false;

            // Create a dummy challenge (User Presence doesn't need a real server challenge for local lock)
            const challenge = new Uint8Array(32);
            window.crypto.getRandomValues(challenge);

            const credential = await navigator.credentials.create({
                publicKey: {
                    challenge,
                    rp: { name: "Lince Safe Mode" },
                    user: {
                        id: new Uint8Array(16),
                        name: "lince_user",
                        displayName: "Lince User",
                    },
                    pubKeyCredParams: [{ alg: -7, type: "public-key" }],
                    authenticatorSelection: {
                        authenticatorAttachment: "platform",
                        userVerification: "required", // Forces FaceID/TouchID/PIN
                    },
                    timeout: 60000,
                    attestation: "none",
                },
            });

            return !!credential;
        } catch (error) {
            console.error("Biometrics failed:", error);
            return false;
        }
    };

    return { isAvailable, authenticate };
}
