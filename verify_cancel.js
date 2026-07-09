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

async function runCancelTest() {
    const sessionId = 'test-cancel-' + Date.now();
    console.log("Starting Cancellation Verification...");

    try {
        // --- PRE-REQUISITE: BOOK A SLOT ---
        console.log("\n[Step 1] Initial Connection...");
        await post({ message: "Hello", sessionId });

        console.log("[Step 2] Booking a slot to cancel...");
        await post({ message: "Book appointment", sessionId });
        await post({ message: "CancelUser", sessionId }); // Name
        await post({ message: "Ramesh", sessionId }); // Doctor
        await post({ message: "Tomorrow", sessionId }); // Date
        await post({ message: "14:00", sessionId }); // Time
        let res = await post({ message: "Yes", sessionId }); // Confirm

        // Extract Booking ID from: "Booking Confirmed! Your Booking ID is 123..."
        const match = res.response.match(/Booking ID is (\d+)/);
        if (!match) {
            console.error("❌ SETUP FAILED: Could not get booking ID.");
            return;
        }
        const bookingId = match[1];
        console.log(`✅ Setup Complete. Created Booking ID: ${bookingId}`);

        // --- TESTING CANCELLATION ---
        console.log("\n[Step 3] User: (Re-connecting) Hello");
        await post({ message: "Hello", sessionId });

        console.log("\n[Step 4] User: I want to cancel");
        res = await post({ message: "I want to cancel", sessionId });
        console.log("Bot:", res.response);

        console.log(`\n[Step 4] User: ${bookingId}`);
        res = await post({ message: bookingId, sessionId });
        console.log("Bot:", res.response);

        if (res.response.includes("cancelled successfully")) {
            console.log("\n✅ TEST PASSED: Cancellation flow completed successfully.");
        } else {
            console.error("\n❌ TEST FAILED: Cancellation did not confirm.");
        }

    } catch (e) {
        console.error("\n❌ TEST ERROR:", e.message);
    }
}

// Wait a bit for server to be sure it's up if running immediately
setTimeout(runCancelTest, 1000);
