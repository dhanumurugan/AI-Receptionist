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

async function runNoFlawTest() {
    const sessionId = 'final-' + Date.now();
    console.log("Starting Final Zero-Flaw Test...");

    try {
        await post({ message: "Hello", sessionId });
        await post({ message: "Book appointment", sessionId });
        await post({ message: "Arun", sessionId });
        await post({ message: "Ramesh", sessionId });
        await post({ message: "Today", sessionId });

        // Test Case 1: "today slots irukka?" during ASK_TIME
        console.log("\n[Test 1] User: today slots irukka?");
        let res1 = await post({ message: "today slots irukka?", sessionId });
        console.log("Bot:", res1.response);
        if (res1.response.includes("slots") && res1.response.includes("Ramesh")) {
            console.log("✅ PASS: Availability intent handled during ASK_TIME.");
        } else {
            console.error("❌ FAIL: Intent ignored or rejected.");
        }

        // Test Case 2: Affirmation "pannalam"
        console.log("\n[Test 2] User: 11:00 (followed by pannalam)");
        await post({ message: "11:00", sessionId }); // Use 11:00 which is definitely available
        let res2 = await post({ message: "pannalam", sessionId });
        console.log("Bot:", res2.response);
        if (res2.response.toLowerCase().includes("confirm") || res2.response.includes("booking id")) {
            console.log("✅ PASS: 'pannalam' accepted as affirmation.");
        } else {
            console.error("❌ FAIL: 'pannalam' rejected or misinterpreted.");
        }

        // Test Case 3: Ambiguous Confirmation
        const sessionId2 = 'final2-' + Date.now();
        await post({ message: "Hello", sessionId: sessionId2 });
        await post({ message: "Book", sessionId: sessionId2 });
        await post({ message: "Arun", sessionId: sessionId2 });
        await post({ message: "Ramesh", sessionId: sessionId2 });
        await post({ message: "Today", sessionId: sessionId2 });
        await post({ message: "12:00", sessionId: sessionId2 });

        console.log("\n[Test 3] User: maybe (Ambiguous)");
        let res3 = await post({ message: "maybe", sessionId: sessionId2 });
        console.log("Bot:", res3.response);
        if (res3.response.includes("Puriyala") || res3.response.includes("get that")) {
            console.log("✅ PASS: System asked for clarification instead of cancelling.");
        } else {
            console.error("❌ FAIL: System cancelled or accepted without clarity.");
        }

    } catch (e) {
        console.error("\n❌ TEST ERROR:", e.message);
    }
}

setTimeout(runNoFlawTest, 2000);
