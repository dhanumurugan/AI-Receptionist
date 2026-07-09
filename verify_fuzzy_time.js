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

async function runFuzzyTimeTest() {
    const sessionId = 'fuzzy-' + Date.now();
    console.log("Starting Fuzzy Time Matching Test...");

    try {
        await post({ message: "Hello", sessionId });
        await post({ message: "Book appointment", sessionId });
        await post({ message: "Arun", sessionId });
        await post({ message: "Ramesh", sessionId });
        await post({ message: "Tomorrow", sessionId });

        // Test Case 1: "11" should map to "11:00"
        console.log("\n[Test 1] User: 11");
        let res1 = await post({ message: "11", sessionId });
        console.log("Bot:", res1.response);
        if (res1.response.includes("Confirm")) {
            console.log("✅ PASS: '11' was accepted.");
        } else {
            console.error("❌ FAIL: '11' was rejected.");
        }

        // Test Case 2: "2" should map to "14:00"
        const sessionId2 = 'fuzzy-2-' + Date.now();
        await post({ message: "Hello", sessionId: sessionId2 });
        await post({ message: "Book appointment", sessionId: sessionId2 });
        await post({ message: "Arun", sessionId: sessionId2 });
        await post({ message: "Ramesh", sessionId: sessionId2 });
        await post({ message: "Tomorrow", sessionId: sessionId2 });

        console.log("\n[Test 2] User: 2");
        let res2 = await post({ message: "2", sessionId: sessionId2 });
        console.log("Bot:", res2.response);
        if (res2.response.includes("Confirm")) {
            console.log("✅ PASS: '2' was accepted (mapped to 14:00).");
        } else {
            console.error("❌ FAIL: '2' was rejected.");
        }

        // Test Case 3: "11:00 AM" should map to "11:00"
        const sessionId3 = 'fuzzy-3-' + Date.now();
        await post({ message: "Hello", sessionId: sessionId3 });
        await post({ message: "Book appointment", sessionId: sessionId3 });
        await post({ message: "Arun", sessionId: sessionId3 });
        await post({ message: "Ramesh", sessionId: sessionId3 });
        await post({ message: "Tomorrow", sessionId: sessionId3 });

        console.log("\n[Test 3] User: 11:00 AM");
        let res3 = await post({ message: "11:00 AM", sessionId: sessionId3 });
        console.log("Bot:", res3.response);
        if (res3.response.includes("Confirm")) {
            console.log("✅ PASS: '11:00 AM' was accepted.");
        } else {
            console.error("❌ FAIL: '11:00 AM' was rejected.");
        }

    } catch (e) {
        console.error("\n❌ TEST ERROR:", e.message);
    }
}

setTimeout(runFuzzyTimeTest, 2000);
