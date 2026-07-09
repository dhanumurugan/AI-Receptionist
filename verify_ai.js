const AIService = require('./services/aiService');

const testCases = [
    { text: "Enakku oru appointment venum", expected: "BOOK_APPOINTMENT" },
    { text: "Doctor kita book pannunga", expected: "BOOK_APPOINTMENT" },
    { text: "Naalaiku slot irukka?", expected: "CHECK_AVAILABILITY" },
    { text: "Doctor free ah?", expected: "CHECK_AVAILABILITY" },
    { text: "Intha booking vendaam, cancel pannunga", expected: "CANCEL_APPOINTMENT" },
    { text: "Sorry cancel it", expected: "CANCEL_APPOINTMENT" },
    { text: "Vanakkam", expected: "UNKNOWN" } // Greeting usually handled by state machine, but intent is unknown
];

console.log("Starting Advanced AI Verification (Tanglish)...\n");

async function runTests() {
    let passed = 0;
    for (const [index, test] of testCases.entries()) {
        const result = await AIService.detectIntent(test.text);
        const dateEntity = AIService.extractEntities(test.text);

        // Handle object return from LLM (e.g. { intent: "...", ... }) or string from Regex
        const detectedIntent = (typeof result === 'object' && result !== null) ? result.intent : result;

        const isPass = detectedIntent === test.expected;
        if (isPass) passed++;

        console.log(`[Test ${index + 1}] Input: "${test.text}"`);
        console.log(`   Expected: ${test.expected} | Got: ${detectedIntent}`); // Use detectedIntent for logging
        if (dateEntity.date) console.log(`   Entity Detected: Date=${dateEntity.date}`);
        console.log(`   Status: ${isPass ? '✅ PASS' : '❌ FAIL'}\n`);
    }

    console.log(`Result: ${passed}/${testCases.length} Passed.`);
}

runTests();
