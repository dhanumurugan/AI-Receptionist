const http = require('http');

function get(path) {
    return new Promise((resolve, reject) => {
        const req = http.request({
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: 'GET'
        }, (res) => {
            console.log(`STATUS: ${res.statusCode}`);
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                console.log("Raw Body:", body);
                try {
                    if (res.statusCode !== 200) resolve({ error: `HTTP ${res.statusCode}`, body });
                    else resolve(JSON.parse(body));
                } catch (e) {
                    reject(new Error(`JSON Parse Error: ${e.message}`));
                }
            });
        });
        req.on('error', reject);
        req.end();
    });
}

async function runDashboardTest() {
    console.log("Starting Dashboard Verification...");
    try {
        // 1. Fetch appointments for Doctor ID 1 (Dr. Ramesh)
        console.log("\n[Step 1] Fetching schedule for Dr. Ramesh (ID: 1)...");
        const data = await get('/api/appointments?doctorId=1');

        console.log("Response:", JSON.stringify(data, null, 2));

        if (data.appointments) {
            console.log(`✅ TEST PASSED: Retrieved ${data.appointments.length} appointments.`);
        } else {
            console.error("❌ TEST FAILED: 'appointments' field missing.");
        }

    } catch (e) {
        console.error("❌ TEST ERROR:", e.message);
    }
}

setTimeout(runDashboardTest, 2000);
