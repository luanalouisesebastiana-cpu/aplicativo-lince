export interface AnalysisResult {
    score: number;
    flags: string[];
}

const TOXIC_PATTERNS = [
    // Gaslighting / Manipulação
    { phrase: "você está louca", weight: 20 },
    { phrase: "coisa da sua cabeça", weight: 15 },
    { phrase: "nunca disse isso", weight: 15 },
    { phrase: "sensível demais", weight: 10 },
    { phrase: "exagerando", weight: 10 },
    { phrase: "brincadeira", weight: 5 },
    { phrase: "não aguento mais", weight: 5 },

    // Traição / Segredo
    { phrase: "apaguei msg", weight: 25 },
    { phrase: "modo avião", weight: 15 },
    { phrase: "hora extra", weight: 10 },
    { phrase: "bateria acabou", weight: 10 },
    { phrase: "celular descarregou", weight: 10 },
    { phrase: "ficou sem sinal", weight: 10 },
];

export function analyzeText(text: string): AnalysisResult {
    const normalizedText = text.toLowerCase();
    let score = 0;
    const detectedFlags: string[] = [];

    TOXIC_PATTERNS.forEach((pattern) => {
        if (normalizedText.includes(pattern.phrase)) {
            score += pattern.weight;
            if (!detectedFlags.includes(pattern.phrase)) {
                detectedFlags.push(pattern.phrase);
            }
        }
    });

    // Cap score at 100
    score = Math.min(score, 100);

    // Baseline score just for suspicious keywords presence if no specific phrase matches but context implies (simplified for MVP)
    if (score === 0 && text.trim().length > 0) {
        // Small random baseline for "analysis feeling" if text is long enough, 
        // but purely deterministic for now: 0 if clean.
        score = 0;
    }

    return {
        score,
        flags: detectedFlags,
    };
}
