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

async function runTest() {
    const sessionId = 'test-script-' + Date.now();
    console.log("Starting Verification Test...");

    try {
        // 1. Initial Greeting
        console.log("\n[Step 1] Initial Connection...");
        let res = await post({ message: "Hello", sessionId });
        console.log("Bot:", res.response);

        // 2. Intent - Booking
        console.log("\n[Step 2] User: I want to book an appointment");
        res = await post({ message: "I want to book an appointment", sessionId });
        console.log("Bot:", res.response);

        // 3. Name - Arun
        console.log("\n[Step 3] User: Arun");
        res = await post({ message: "Arun", sessionId });
        console.log("Bot:", res.response);

        // 4. Doctor - Ramesh
        console.log("\n[Step 4] User: Dr. Ramesh");
        res = await post({ message: "Ramesh", sessionId });
        console.log("Bot:", res.response);

        // 5. Date - Tomorrow
        console.log("\n[Step 5] User: Tomorrow");
        res = await post({ message: "Tomorrow", sessionId });
        console.log("Bot:", res.response);

        // 6. Time - 10:00 (Assuming it is available)
        console.log("\n[Step 6] User: 10:00");
        res = await post({ message: "10:00", sessionId });
        console.log("Bot:", res.response);

        // 7. Confirm - Yes
        console.log("\n[Step 7] User: Yes");
        res = await post({ message: "Yes", sessionId });
        console.log("Bot:", res.response);

        if (res.response.includes("Confirmed")) {
            console.log("\n✅ TEST PASSED: Booking flow completed successfully.");
        } else {
            console.error("\n❌ TEST FAILED: Booking did not confirm.");
        }

    } catch (e) {
        console.error("\n❌ TEST ERROR:", e.message);
    }
}

// Wait a bit for server to be sure it's up if running immediately
setTimeout(runTest, 2000);
