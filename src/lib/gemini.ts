const apiKey = process.env.LONGCAT_API_KEY;
const modelName = process.env.LONGCAT_MODEL || "LongCat-Flash-Lite";
const baseURL = "https://api.longcat.chat/openai/v1/chat/completions";

export async function analyzeWithGemini(text: string) {
  if (!apiKey) {
    throw new Error("AI API Key not configured");
  }

  const prompt = `
    Você é um especialista em psicologia comportamental e detecção de mentiras e profissional em linguagem corporal e micro expressões chamado "Lince".
    Analise a seguinte conversa ou texto em busca de sinais de:
    1. Gaslighting (manipulação da realidade)
    2. Inconsistências ou defensividade excessiva
    3. Tentativas de desviar o foco (Blameshifting)
    4. Indícios de traição ou segredos

    Analise com profundidade.

    Texto para análise:
    "${text}"

    Retorne APENAS um JSON com o seguinte formato, sem markdown:
    {
      "score": number, // 0 a 100, onde 100 é risco altíssimo de mentira/manipulação
      "flags": ["string", "string"], // Lista de frases exatas do texto que são suspeitas ou categorias de comportamento (ex: "Defensividade: 'Eu nunca faria isso'")
      "analysis": "string" // Uma breve explicação de 2 frases sobre o veredito.
    }
  `;

  try {
    const response = await fetch(baseURL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: "system", content: "You are a JSON-only response bot." },
          { role: "user", content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 1000
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`LongCat API Error: ${response.status} ${response.statusText}`, errorText);
      throw new Error(`LongCat API Error: ${response.status}`);
    }

    const data = await response.json();
    const responseText = data.choices[0]?.message?.content || "";

    // Clean markdown code blocks if present
    const cleanText = responseText.replace(/```json/g, "").replace(/```/g, "").trim();

    return JSON.parse(cleanText);
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return null;
  }
}
