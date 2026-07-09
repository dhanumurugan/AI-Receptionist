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

async function runConflictTest() {
    const session1 = 'Arun-' + Date.now();
    const session2 = 'Another-' + Date.now();

    console.log("Starting Conflict Prevention Test...");

    try {
        // --- 1. Arun's Flow ---
        console.log("\n[Arun] Flow starting...");
        await post({ message: "Hello", sessionId: session1 });
        await post({ message: "Book appointment", sessionId: session1 });
        await post({ message: "Arun", sessionId: session1 });
        await post({ message: "Ramesh", sessionId: session1 });
        await post({ message: "Tomorrow", sessionId: session1 });

        console.log("[Arun] Requesting 10:00 AM...");
        let res1 = await post({ message: "10:00", sessionId: session1 });
        console.log("[Arun] Bot:", res1.response); // Should ask for confirmation

        // --- 2. Another Patient's Flow ---
        console.log("\n[Another] Flow starting...");
        await post({ message: "Hello", sessionId: session2 });
        await post({ message: "Book appointment", sessionId: session2 });
        await post({ message: "Another Patient", sessionId: session2 });
        await post({ message: "Ramesh", sessionId: session2 });
        await post({ message: "Tomorrow", sessionId: session2 });

        console.log("[Another] Requesting 10:00 AM (while Arun is confirming)...");
        let res2 = await post({ message: "10:00", sessionId: session2 });
        console.log("[Another] Bot:", res2.response);

        if (res2.response.includes("not available")) {
            console.log("✅ SUCCESS: System prevented second patient from picking same slot while it was being reserved/already checked.");
        }

        // --- 3. Arun confirms ---
        console.log("\n[Arun] Confirming Yes...");
        res1 = await post({ message: "Yes", sessionId: session1 });
        console.log("[Arun] Bot:", res1.response);

        // --- 4. Another Patient tries again after Arun confirmed ---
        console.log("\n[Another] Requesting 10:00 AM again (after Arun confirmed)...");
        res2 = await post({ message: "10:00", sessionId: session2 });
        console.log("[Another] Bot:", res2.response);

        if (res2.response.includes("not available")) {
            console.log("✅ SUCCESS: System prevented booking after slot was confirmed.");
        } else {
            console.error("❌ FAILED: System allowed booking a taken slot.");
        }

    } catch (e) {
        console.error("\n❌ TEST ERROR:", e.message);
    }
}

setTimeout(runConflictTest, 2000);
