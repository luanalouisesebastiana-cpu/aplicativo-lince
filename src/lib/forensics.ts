import ExifReader from 'exifreader';
import { differenceInMinutes } from 'date-fns';

export interface ForensicsResult {
    fileName?: string;
    verdict: "MATCH" | "MISMATCH" | "NO_METADATA" | "SUSPICIOUS" | "OCR_MATCH" | "OCR_MISMATCH";
    metadata: {
        dateOriginal: string | null;
        gps: { lat: number; lng: number } | null;
        device: string | null;
        ocrTime?: string | null;
    };
    details: string[];
}

// Regex patterns for time (HH:mm)
const TIME_REGEX = /([0-1]?[0-9]|2[0-3]):([0-5][0-9])/;

export function analyzeTimestampFromText(text: string, claimedTime: Date): { match: boolean; timeFound: string | null } | null {
    const timeMatch = text.match(TIME_REGEX);
    if (!timeMatch) return null;

    const [fullTime, h, m] = timeMatch;
    const hours = parseInt(h);
    const minutes = parseInt(m);

    // Create a date object for the found time, assuming it's today (relative to claimed time)
    const timeFoundDate = new Date(claimedTime);
    timeFoundDate.setHours(hours, minutes, 0, 0);

    const diff = Math.abs(differenceInMinutes(timeFoundDate, claimedTime));

    // 1 hour tolerance
    return {
        match: diff < 60,
        timeFound: fullTime
    };
}

export async function analyzeAlibi(fileBuffer: ArrayBuffer, claimedTime: Date): Promise<ForensicsResult> {
    let tags;
    try {
        tags = ExifReader.load(fileBuffer);
    } catch {
        // If EXIF parsing fails completely
        return {
            verdict: "NO_METADATA",
            metadata: { dateOriginal: null, gps: null, device: null },
            details: ["⚠️ Falha ao ler metadados do arquivo."],
        };
    }

    const details: string[] = [];

    // Extract Date
    let dateOriginal: Date | null = null;
    let dateString: string | null = null;

    // Common tags for date
    const dateTag = tags['DateTimeOriginal'] || tags['DateTimeDigitized'] || tags['CreateDate'];

    if (dateTag && dateTag.description) {
        // EXIF date format is usually "YYYY:MM:DD HH:MM:SS"
        const [datePart, timePart] = dateTag.description.split(' ');
        if (datePart && timePart) {
            const [y, m, d] = datePart.split(':');
            const [h, min, s] = timePart.split(':');
            dateOriginal = new Date(parseInt(y), parseInt(m) - 1, parseInt(d), parseInt(h), parseInt(min), parseInt(s));
            dateString = dateTag.description;
        }
    }

    // Extract GPS
    // Simple check for existence
    const hasGPS = tags['GPSLatitude'] && tags['GPSLongitude'];
    if (hasGPS) {
        details.push("📍 Localização GPS encontrada no arquivo.");
    }

    const device = tags['Model']?.description || null;
    if (device) details.push(`📸 Dispositivo: ${device}`);

    // Verdict Logic for EXIF
    if (!dateOriginal) {
        return {
            verdict: "NO_METADATA",
            metadata: { dateOriginal: null, gps: null, device },
            details: ["⚠️ Metadados de data não encontrados.", "Isso é comum em fotos de redes sociais."],
        };
    }

    const diffMinutes = Math.abs(differenceInMinutes(dateOriginal, claimedTime));

    if (diffMinutes < 60) {
        return {
            verdict: "MATCH",
            metadata: { dateOriginal: dateString, gps: null, device }, // GPS object simplified
            details: [...details, "✅ Metadados EXIF: A data da foto é compatível com o horário alegado."],
        };
    } else {
        return {
            verdict: "MISMATCH",
            metadata: { dateOriginal: dateString, gps: null, device },
            details: [
                ...details,
                `❌ Divergência Temporal (EXIF): A foto foi tirada em ${dateString}.`,
                `A diferença é de aprox. ${Math.round(diffMinutes / 60)} horas.`,
            ],
        };
    }
}
