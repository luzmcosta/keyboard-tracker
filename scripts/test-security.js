/**
 * Security validation test for the keyboard tracker
 * Tests the enhanced input validation functions
 */

// Test the validation functions (this would run in the renderer context)
function testSecurityEnhancements() {
    console.log('🧪 Testing Security Enhancements...\n');

    // Test 1: Input validation
    console.log('1. Testing input validation...');

    // Test valid input
    const validResult = validateKeymapInput('My Keyboard Config', '{"layout": "qwerty", "keys": {"a": "a"}}');
    console.log('✅ Valid input test:', validResult.isValid ? 'PASS' : 'FAIL');

    // Test invalid characters
    const invalidCharsResult = validateKeymapInput('<script>alert("xss")</script>', '{}');
    console.log('✅ Invalid characters test:', !invalidCharsResult.isValid ? 'PASS' : 'FAIL');

    // Test too large input
    const largeData = '{"data": "' + 'x'.repeat(1024 * 1024 + 1) + '"}';
    const largeSizeResult = validateKeymapInput('Test', largeData);
    console.log('✅ Size limit test:', !largeSizeResult.isValid ? 'PASS' : 'FAIL');

    // Test dangerous properties
    const dangerousResult = validateKeymapInput('Test', '{"__proto__": {"isAdmin": true}}');
    console.log('✅ Dangerous properties test:', !dangerousResult.isValid ? 'PASS' : 'FAIL');

    // Test 2: Error sanitization
    console.log('\n2. Testing error sanitization...');

    const sensitiveError = 'Error: ENOENT: no such file or directory, open \'/Users/sensitive/secret.txt\'';
    const sanitized = sanitizeErrorMessage(sensitiveError);
    const containsSensitive = sanitized.includes('/Users/sensitive');
    console.log('✅ Path sanitization test:', !containsSensitive ? 'PASS' : 'FAIL');

    // Test HTML removal
    const htmlError = 'Error: <script>alert("xss")</script> invalid input';
    const sanitizedHtml = sanitizeErrorMessage(htmlError);
    const containsHtml = sanitizedHtml.includes('<script>');
    console.log('✅ HTML removal test:', !containsHtml ? 'PASS' : 'FAIL');

    // Test 3: Configuration sanitization
    console.log('\n3. Testing configuration sanitization...');

    const dangerousConfig = {
        layout: 'qwerty',
        __proto__: { isAdmin: true },
        constructor: { name: 'evil' },
        keys: { a: 'a' }
    };
    const sanitizedConfig = sanitizeKeymapData(dangerousConfig);
    const hasPrototype = Object.prototype.hasOwnProperty.call(sanitizedConfig, '__proto__');
    const hasConstructor = Object.prototype.hasOwnProperty.call(sanitizedConfig, 'constructor');
    console.log('✅ Prototype pollution test:', !hasPrototype && !hasConstructor ? 'PASS' : 'FAIL');

    console.log('\n🎉 Security enhancement tests completed!');
}

// Test depth calculation
function testDepth() {
    const deep = {a: {b: {c: {d: {e: {f: {g: {h: {i: {j: {k: 'too deep'}}}}}}}}}}};
    const depth = getObjectDepth(deep);
    console.log('✅ Depth calculation test:', depth === 11 ? 'PASS' : 'FAIL');
}

// Only for testing - would be integrated into the renderer in production
if (typeof window === 'undefined') {
    console.log('Security enhancement functions are ready for integration.');
    console.log('These tests would run in the renderer context with the actual functions.');
}
