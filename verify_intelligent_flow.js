const http = require('http');

function post(data) {
    return new Promise((resolve, reject) => {
        const req = http.request({
            hostname: 'localhost',
            port: 3000,
            path: '/chat',
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        }, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => resolve(JSON.parse(body)));
        });
        req.on('error', reject);
        req.write(JSON.stringify(data));
        req.end();
    });
}

async function runIntelligentTest() {
    const sessionId = 'intel-' + Date.now();
    console.log("Starting Intelligent Flow Test...");

    try {
        await post({ message: "Hello", sessionId });
        await post({ message: "Book appointment", sessionId });
        await post({ message: "Arun", sessionId });

        // Test Case 1: Symptom mapping "feaver"
        console.log("\n[Test 1] User: i have feaver");
        let res1 = await post({ message: "i have feaver", sessionId });
        console.log("Bot:", res1.response);
        if (res1.response.includes("Ramesh")) {
            console.log("✅ PASS: 'feaver' matched Dr. Ramesh.");
        } else {
            console.error("❌ FAIL: 'feaver' did not match doctor.");
        }

        await post({ message: "Today", sessionId });

        // Test Case 2: Fuzzy time matching "2"
        console.log("\n[Test 2] User: 2");
        let res2 = await post({ message: "2", sessionId });
        console.log("Bot:", res2.response);
        if (res2.response.includes("confirm")) {
            console.log("✅ PASS: '2' was accepted (Confirm step reached).");
        } else {
            console.error("❌ FAIL: '2' was rejected.");
        }

    } catch (e) {
        console.error("\n❌ TEST ERROR:", e.message);
    }
}

setTimeout(runIntelligentTest, 2000);
