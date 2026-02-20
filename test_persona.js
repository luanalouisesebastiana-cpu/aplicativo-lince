const fetch = require('node-fetch');

async function testPersona() {
    const text = "Ele disse que eu sou louca por desconfiar dele, mas eu vi a mensagem.";
    console.log(`Testando persona com texto: "${text}"\n`);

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
        console.log("Hints:", data.hints);

        const hintsStr = data.hints.join(' ').toLowerCase();
        const keywords = ['amiga', 'confia', 'intuição', 'louca', 'sinal'];
        const found = keywords.filter(k => hintsStr.includes(k));

        console.log("\nPalavras-chave da persona encontradas:", found);

        if (found.length > 0) {
            console.log("✅ SUCESSO: Persona 'Lince' detectada!");
        } else {
            console.log("⚠️ AVISO: Nenhuma palavra-chave da persona encontrada. Verifique o prompt.");
        }

    } catch (error) {
        console.error("Erro no teste:", error);
    }
}

testPersona();
