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

async function runSymptomStartTest() {
    const sessionId = 'symp-' + Date.now();
    console.log("Starting Symptom-at-Start Test...");

    try {
        await post({ message: "Hello", sessionId });

        console.log("\n[Test] User: enaku feaver");
        let res = await post({ message: "enaku feaver", sessionId });
        console.log("Bot:", res.response);

        if (res.response.includes("peyer") || res.response.includes("name")) {
            console.log("✅ PASS: 'feaver' correctly triggered booking (asking for name).");
        } else {
            console.error("❌ FAIL: 'feaver' was rejected or ignored.");
        }

    } catch (e) {
        console.error("\n❌ TEST ERROR:", e.message);
    }
}

setTimeout(runSymptomStartTest, 2000);
