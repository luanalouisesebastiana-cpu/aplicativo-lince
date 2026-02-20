import { randomBytes, createCipheriv, createDecipheriv } from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || ''; // Must be 32 bytes
const IV_LENGTH = 16; // For AES, this is always 16

export class EncryptionService {
    constructor() {
        if (!ENCRYPTION_KEY || ENCRYPTION_KEY.length < 32) {
            console.warn('⚠️ ENCRYPTION_KEY is missing or too short. Secure features may fail.');
        }
    }

    encrypt(text: string): string {
        if (!text) return text;
        try {
            const iv = randomBytes(IV_LENGTH);
            const cipher = createCipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
            let encrypted = cipher.update(text);
            encrypted = Buffer.concat([encrypted, cipher.final()]);
            const authTag = cipher.getAuthTag();

            // Format: IV:AuthTag:EncryptedData
            return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
        } catch (error) {
            console.error('Encryption failed:', error);
            throw new Error('Failed to encrypt data');
        }
    }

    decrypt(text: string): string {
        if (!text) return text;
        try {
            const textParts = text.split(':');
            if (textParts.length !== 3) return text; // Not encrypted or invalid format

            const iv = Buffer.from(textParts[0], 'hex');
            const authTag = Buffer.from(textParts[1], 'hex');
            const encryptedText = Buffer.from(textParts[2], 'hex');

            const decipher = createDecipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
            decipher.setAuthTag(authTag);
            let decrypted = decipher.update(encryptedText);
            decrypted = Buffer.concat([decrypted, decipher.final()]);

            return decrypted.toString();
        } catch (error) {
            console.error('Decryption failed:', error);
            // Return original text if decryption fails (fallback strategy, or throw)
            return text;
        }
    }
}

export const encryption = new EncryptionService();
