const test = require('node:test');
const assert = require('node:assert/strict');
const {
    isAdminEmail,
    isValidEmail,
    stripHeaderNewlines,
    escapeHtml,
    isOriginAllowed,
    createRateLimiter,
    validateEmailPayload
} = require('../lib/security');

test('isAdminEmail matches configured admin emails case-insensitively', () => {
    assert.equal(isAdminEmail('admin@unibolt.in'), true);
    assert.equal(isAdminEmail('HARSHIT@GMAIL.COM'), true);
    assert.equal(isAdminEmail('student@example.com'), false);
    assert.equal(isAdminEmail(''), false);
});

test('isOriginAllowed allows same host, localhost, unibolt.in, and blocks untrusted origins', () => {
    assert.equal(isOriginAllowed(undefined, 'example.run.app'), true);
    assert.equal(isOriginAllowed('https://example.run.app', 'example.run.app'), true);
    assert.equal(isOriginAllowed('http://localhost:3000', '127.0.0.1:3000'), true);
    assert.equal(isOriginAllowed('https://app.unibolt.in', 'other.com'), true);
    assert.equal(isOriginAllowed('https://evil-attacker.example', 'example.run.app'), false);
    assert.equal(isOriginAllowed('javascript:alert(1)', 'example.run.app'), false);
});

test('createRateLimiter enforces maxRequests per window and resets after windowMs', () => {
    const limiter = createRateLimiter({ windowMs: 1000, maxRequests: 2 });
    assert.equal(limiter.check('uid-1', 100).allowed, true);
    assert.equal(limiter.check('uid-1', 200).allowed, true);
    assert.equal(limiter.check('uid-1', 300).allowed, false);
    assert.equal(limiter.check('uid-2', 300).allowed, true);
    assert.equal(limiter.check('uid-1', 1200).allowed, true);
});

test('validateEmailPayload sanitizes headers, escapes names, and enforces sender/recipient validation', () => {
    const valid = validateEmailPayload({
        fromEmail: 'support@unibolt.in',
        toEmail: 'student@example.com',
        name: '<script>alert(1)</script>',
        subject: 'Welcome\r\nBcc: attacker@evil.com',
        html: '<p>Hello</p>'
    });
    assert.equal(valid.ok, true);
    assert.equal(valid.subject, 'Welcome Bcc: attacker@evil.com');
    assert.equal(valid.name, '&lt;script&gt;alert(1)&lt;/script&gt;');

    const badSender = validateEmailPayload({
        fromEmail: 'spoof@evil.com',
        toEmail: 'student@example.com',
        subject: 'Hi',
        html: '<p>Hello</p>'
    });
    assert.equal(badSender.ok, false);
    assert.equal(badSender.status, 400);

    const emptyBulk = validateEmailPayload({
        type: 'bulk',
        subject: 'Update',
        html: '<p>Hi</p>',
        studentsList: []
    });
    assert.equal(emptyBulk.ok, false);
    assert.equal(isValidEmail('user@domain.com'), true);
    assert.equal(stripHeaderNewlines('a\r\nb'), 'a b');
    assert.equal(escapeHtml('"test"'), '&quot;test&quot;');
});
