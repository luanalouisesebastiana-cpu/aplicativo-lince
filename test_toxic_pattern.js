const fetch = require('node-fetch');

async function testToxicPattern() {
    // Texto baseado no print do usuário: Insistência, invasão de espaço, inversão de culpa.
    const text = "Eu bloqueiei ele pra não receber ligação, e ele perguntou 'qual a necessidade?'. Eu disse pra ele parar de invadir meu espaço. Ele disse 'Se eu quisesse conversar com vc, eu iria responder'. Ele disse que eu não respondo e ele se sente no direito de ligar. Disse que eu sou chata e forço as coisas.";

    console.log(`Testando detecção de padrão tóxico com texto: "${text}"\n`);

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
        const riskHigh = data.risk >= 70;
        const labelHigh = data.label === 'Alto';
        const hintsStr = data.hints.join(' ').toLowerCase();
        const keywords = ['limite', 'invasão', 'controle', 'culpa', 'manipula', 'sinal'];
        const foundKeywords = keywords.filter(k => hintsStr.includes(k));

        if (riskHigh && labelHigh) {
            console.log("\n✅ SUCESSO: Risco Alto detectado corretamente!");
        } else {
            console.log(`\n❌ FALHA: Risco esperado > 70, recebido ${data.risk}.`);
        }

        if (foundKeywords.length > 0) {
            console.log(`✅ SUCESSO: Palavras-chave relevantes encontradas nas dicas: ${foundKeywords.join(', ')}`);
        } else {
            console.log("⚠️ AVISO: Nenhuma palavra-chave específica encontrada nas dicas.");
        }

    } catch (error) {
        console.error("Erro no teste:", error);
    }
}

testToxicPattern();
