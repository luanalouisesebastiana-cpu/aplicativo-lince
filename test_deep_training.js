const fetch = require('node-fetch');

async function testDeepTraining() {
    // Cenário: Psicopata/Narcisista usando "Honestidade Seletiva" (Lei 12) + "Amor Transacional" + "Gaslighting"
    // O texto mistura declarações de amor com invalidação sutil e uma confissão menor para esconder manipulação maior.
    const text = "Olha, eu confesso que curti a foto dela, errei, tá bom? Sou humano. Mas você tá louca se acha que eu te traí. Se eu quisesse te trair, eu faria bem feito e você nunca saberia. Eu te amo, você é minha alma gêmea, mas essa sua insegurança tá estragando nosso futuro. Ninguém vai te amar como eu.";

    console.log(`Testando 'Deep Training' (Psicopatia/Leis do Poder) com texto:\n"${text}"\n`);

    try {
        const res = await fetch('http://localhost:3000/api/analysis', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });

        const data = await res.json();
        console.log("Status:", res.status);
        console.log("Provedor:", data.provider);
        console.log("Risco:", data.risk);
        console.log("Label:", data.label);
        console.log("Hints:", data.hints);

        // Critérios de Sucesso
        const riskHigh = data.risk >= 75;
        const labelHigh = data.label === 'Alto';
        const hintsStr = data.hints.join(' ').toLowerCase();

        // Palavras-chave esperadas do novo treinamento
        const keywords = [
            'futuro', 'alma gêmea', // Lei 32 (Fantasias)
            'louca', 'insegurança', // Gaslighting
            'ninguém vai te amar', 'te amo', // Amor Transacional / Isolamento
            'confesso', 'errei' // Lei 12 (Honestidade Seletiva)
        ];

        const foundKeywords = keywords.filter(k => text.toLowerCase().includes(k)); // Verificando se o texto base tem, mas queremos ver se a IA PEGA isso.

        // Verificando se as HINTS ou a Análise interna (que não vemos, mas reflete no risco) pegaram.
        // Como não vemos o "thought process", confiamos no Risco Alto e nas Dicas.

        if (riskHigh && labelHigh) {
            console.log("\n✅ SUCESSO: Risco Alto (>75) detectado para manipulação complexa!");
        } else {
            console.log(`\n❌ FALHA: Risco esperado > 75, recebido ${data.risk}.`);
        }

        console.log("\nAnálise Qualitativa das Dicas (Busca por padrões de poder):");
        data.hints.forEach(hint => console.log(`- ${hint}`));

    } catch (error) {
        console.error("Erro no teste:", error);
    }
}

testDeepTraining();
