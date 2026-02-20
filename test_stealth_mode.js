const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    console.log("🚀 Iniciando Teste do Modo Camuflagem (V4 - Features Refined)...");

    try {
        // 1. Initial State: Locked (Disguise Enabled by default)
        console.log("1️⃣  Verificando estado inicial...");
        // Ensure cookies set to default enabled
        await context.addCookies([{ name: 'lince-disguise-enabled', value: '1', domain: 'localhost', path: '/' }]);

        await page.goto('http://localhost:3000/intro'); // Should redirect if locked? No, intro is public.
        // Go to root to test lock
        await page.goto('http://localhost:3000/');
        await page.waitForTimeout(2000);

        if (!page.url().includes("3000/")) { // Check for root or calc
            // It might be calculator on root.
        }

        console.log("📸 Screenshot salvo: stealth_calculator_initial.png");
        await page.screenshot({ path: 'stealth_calculator_initial.png' });

        // Wait for calculator to be interactive
        await page.waitForSelector('button:has-text("1")');
        await page.click('#calc-screen', { force: true }); // Focus
        await page.waitForTimeout(5000); // Wait for hydration (Generous wait)

        // 2. Unlock Sequence (New Code: 7391=)
        console.log("2️⃣  Executando Sequência Secreta (7391=)...");
        await page.click('button:has-text("AC")', { force: true });
        await page.waitForTimeout(500);

        await page.click('button:has-text("7")', { force: true });
        await page.waitForTimeout(300);
        await page.click('button:has-text("3")', { force: true });
        await page.waitForTimeout(300);
        await page.click('button:has-text("9")', { force: true });
        await page.waitForTimeout(300);
        await page.click('button:has-text("1")', { force: true });
        await page.waitForTimeout(300);

        // Debug: Check Display
        const displayVal = await page.innerText('#calc-screen');
        console.log(`🖥️  Display shows: "${displayVal}"`);

        console.log("🔓 Clicando em desbloquear (=)...");
        await page.click('text==', { force: true });

        // Aguardar transição
        await page.waitForURL('**/intro', { timeout: 10000 });
        console.log("📍 URL Final (Unlock):", page.url());

        if (!page.url().includes("/intro")) {
            throw new Error("❌ Falha: Não redirecionou para /intro após desbloqueio.");
        }
        console.log("✅ SUCESSO: Lince Desbloqueado com código 7391!");

        // 3. Test Failure Logic (Forgot Password)
        console.log("\n3️⃣  Testando Lógica de Falha (Esqueceu a Senha)...");
        // Reset state to locked
        await context.clearCookies();
        await context.addCookies([{ name: 'lince-disguise-enabled', value: '1', domain: 'localhost', path: '/' }]);
        await context.addCookies([{ name: 'lince-unlocked', value: 'false', domain: 'localhost', path: '/' }]);

        await page.goto('http://localhost:3000/');
        await page.waitForTimeout(1000);

        // Simulate 6 failures
        console.log("   Simulando 6 tentativas falhas...");
        for (let i = 0; i < 6; i++) {
            await page.click('button:has-text("1")'); // Type '1'
            await page.click('button:has-text("=")'); // Fail match
            await page.waitForTimeout(100);
        }

        await page.waitForTimeout(1000); // Wait for modal animation

        // Check for Modal text
        const content = await page.content();
        if (content.includes("Esqueceu a senha?")) {
            console.log("✅ SUCESSO: Modal 'Esqueceu a senha?' apareceu.");

            // Test "Sim" button interaction (Mock alert or just check if button exists)
            // We can't easily capture alert() in this headless script without event listener setup
            // checking if 'Sim' exists is enough for UI check
            if (content.includes("Sim")) {
                console.log("✅ Botão 'Sim' detectado.");
            }
        } else {
            // Screenshot for debug
            await page.screenshot({ path: 'stealth_fail_debug.png' });
            console.log("📸 Debug shot saved: stealth_fail_debug.png");
            throw new Error("❌ FALHA: Modal não apareceu após 6 falhas.");
        }

        // 4. Test Disabling Disguise
        console.log("\n4️⃣  Testando Desativação do Modo Camuflagem...");
        await context.addCookies([{ name: 'lince-disguise-enabled', value: '0', domain: 'localhost', path: '/' }]);
        await page.goto('http://localhost:3000/');
        await page.waitForLoadState('networkidle');

        console.log("📍 URL após desativar:", page.url());
        if (page.url().includes("/intro")) {
            console.log("✅ SUCESSO: Redirecionou para /intro com camuflagem desativada.");
        } else {
            throw new Error("❌ Falha: Permaneceu na calculadora.");
        }

        console.log("\n🎉 TODOS OS TESTES PASSARAM!");

    } catch (error) {
        console.error("FATAL ERROR:", error);
        process.exit(1);
    } finally {
        await browser.close();
    }
})();
