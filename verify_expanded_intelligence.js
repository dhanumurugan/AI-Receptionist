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

async function runExpandedVerification() {
    console.log("Starting Expanded Intelligence Verification...");

    try {
        // Test 1: ENT symptom mapping
        const s1 = 'ent-' + Date.now();
        console.log("\n[Test 1] User: i have ear pain");
        await post({ message: "Hello", sessionId: s1 });
        await post({ message: "Book appointment", sessionId: s1 });
        await post({ message: "Arun", sessionId: s1 });
        let res1 = await post({ message: "i have ear pain", sessionId: s1 });
        console.log("Bot:", res1.response);
        if (res1.response.includes("Kavita")) {
            console.log("✅ PASS: 'ear pain' matched Dr. Kavita.");
        } else {
            console.error("❌ FAIL: 'ear pain' did not match doctor.");
        }

        // Test 2: Direct doctor booking (Skip ASK_DOCTOR)
        const s2 = 'direct-' + Date.now();
        console.log("\n[Test 2] User: book dr balan");
        await post({ message: "Hello", sessionId: s2 });
        let res2 = await post({ message: "book dr balan", sessionId: s2 });
        console.log("Bot:", res2.response);
        if (res2.response.toLowerCase().includes("date")) {
            console.log("✅ PASS: Direct booking skipped name/doctor steps and asked for date.");
        } else {
            console.error("❌ FAIL: Direct booking did not skip steps correctly.");
        }

        // Test 3: After-Hours Intelligence (9 PM)
        const s3 = 'hours-' + Date.now();
        console.log("\n[Test 3] User: 9 pm");
        await post({ message: "Hello", sessionId: s3 });
        await post({ message: "Book Dr Kavita", sessionId: s3 });
        await post({ message: "Today", sessionId: s3 });
        let res3 = await post({ message: "9 pm", sessionId: s3 });
        console.log("Bot:", res3.response);
        if (res3.response.includes("close") && res3.response.includes("Tomorrow")) {
            console.log("✅ PASS: 9 PM request triggered after-hours suggestion.");
        } else {
            console.error("❌ FAIL: After-hours logic failed.");
        }

    } catch (e) {
        console.error("\n❌ TEST ERROR:", e.message);
    }
}

setTimeout(runExpandedVerification, 2000);
