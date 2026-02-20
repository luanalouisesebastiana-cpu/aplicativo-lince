const fs = require('fs');
const path = require('path');

async function testModels() {
    // Manually load .env.local
    const envPath = path.resolve(__dirname, '../.env.local');
    let key = null;
    let modelName = "LongCat-Flash-Lite";

    try {
        const envContent = fs.readFileSync(envPath, 'utf-8');
        const keyMatch = envContent.match(/LONGCAT_API_KEY=(.+)/);
        key = keyMatch ? keyMatch[1].trim() : null;

        const modelMatch = envContent.match(/LONGCAT_MODEL=(.+)/);
        if (modelMatch) modelName = modelMatch[1].trim();
    } catch (e) {
        console.error("Error reading .env.local", e);
    }

    if (!key) {
        console.error("❌ No LONGCAT_API_KEY found in .env.local");
        return;
    }

    console.log(`🔑 Using Key: ${key.substring(0, 5)}...`);
    console.log(`🤖 Target Model: ${modelName}`);
    console.log(`📡 Endpoint: https://api.longcat.chat/openai/v1/chat/completions`);

    const prompt = "Oi, você está funcionando?";

    console.log(`🧪 Testing '${modelName}'...`);

    try {
        // Dynamic import for fetch in older Node versions if needed, 
        // but Node 18+ has global fetch.
        const response = await fetch("https://api.longcat.chat/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${key}`
            },
            body: JSON.stringify({
                model: modelName,
                messages: [
                    { role: "user", content: prompt }
                ],
                max_tokens: 100
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errText}`);
        }

        const data = await response.json();
        console.log("✅ SUCCESS!");
        console.log("   Response:", data.choices[0].message.content.trim());

    } catch (error) {
        console.log("❌ Error:", error.message);
    }
}

testModels();
