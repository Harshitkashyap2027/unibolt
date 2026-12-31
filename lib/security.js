// lib/security.js — Pure security, validation, CORS, and rate-limiting helpers

const DEFAULT_ADMIN_EMAILS = ['admin@unibolt.in', 'harshit@gmail.com'];
const ALLOWED_SENDER_DOMAINS = ['unibolt.in'];
const ALLOWED_SENDER_EMAILS = new Set([
    'admin@unibolt.in',
    'support@unibolt.in',
    'info@unibolt.in',
    'careers@unibolt.in',
    'noreply@unibolt.in'
]);

const EMAIL_RE = /^[^\s@<>()[\]\\,;:\s@"]+@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;

function parseCsvList(value, fallback = []) {
    if (!value || typeof value !== 'string') return fallback;
    return value
        .split(',')
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);
}

function isAdminEmail(email, adminEmails = DEFAULT_ADMIN_EMAILS) {
    if (!email || typeof email !== 'string') return false;
    const normalized = email.trim().toLowerCase();
    return adminEmails.map(e => e.toLowerCase()).includes(normalized);
}

function isValidEmail(email) {
    if (typeof email !== 'string') return false;
    const trimmed = email.trim();
    if (trimmed.length < 3 || trimmed.length > 254) return false;
    return EMAIL_RE.test(trimmed);
}

function stripHeaderNewlines(value) {
    if (typeof value !== 'string') return '';
    return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function isOriginAllowed(origin, hostHeader, allowedOriginsCsv = '') {
    // Same-origin or non-browser server-to-server calls without Origin header
    if (!origin) return true;

    let parsed;
    try {
        parsed = new URL(origin);
    } catch {
        return false;
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return false;
    }

    // Match current request Host / X-Forwarded-Host
    if (hostHeader && parsed.host.toLowerCase() === String(hostHeader).trim().toLowerCase()) {
        return true;
    }

    // Local development loopback
    const hostname = parsed.hostname.toLowerCase();
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return true;
    }

    // Explicit allowlist from ALLOWED_ORIGINS env var
    const extraAllowed = parseCsvList(allowedOriginsCsv);
    if (extraAllowed.includes(origin.toLowerCase())) {
        return true;
    }

    // Official UniBolt domains
    if (hostname === 'unibolt.in' || hostname.endsWith('.unibolt.in')) {
        return true;
    }

    return false;
}

function createRateLimiter({ windowMs = 60_000, maxRequests = 20 } = {}) {
    const buckets = new Map();

    return {
        check(key, now = Date.now()) {
            const safeKey = String(key || 'anonymous');
            const existing = buckets.get(safeKey);
            if (!existing || now - existing.windowStart >= windowMs) {
                buckets.set(safeKey, { windowStart: now, count: 1 });
                return { allowed: true, remaining: maxRequests - 1, resetAt: now + windowMs };
            }
            if (existing.count >= maxRequests) {
                return {
                    allowed: false,
                    remaining: 0,
                    resetAt: existing.windowStart + windowMs
                };
            }
            existing.count += 1;
            return {
                allowed: true,
                remaining: maxRequests - existing.count,
                resetAt: existing.windowStart + windowMs
            };
        },
        reset() {
            buckets.clear();
        }
    };
}

function resolveSenderEmail(fromEmail, defaultSender = 'admin@unibolt.in') {
    if (!fromEmail || typeof fromEmail !== 'string') return defaultSender;
    const cleaned = stripHeaderNewlines(fromEmail).toLowerCase();
    if (ALLOWED_SENDER_EMAILS.has(cleaned)) return cleaned;
    if (isValidEmail(cleaned)) {
        const domain = cleaned.split('@')[1];
        if (ALLOWED_SENDER_DOMAINS.includes(domain)) return cleaned;
    }
    return null;
}

function validateEmailPayload(body, defaultSender = 'admin@unibolt.in') {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { ok: false, status: 400, message: 'Invalid JSON request body' };
    }

    const { type, email, toEmail, fromEmail, name, subject, html, studentsList } = body;
    const resolvedFrom = resolveSenderEmail(fromEmail, defaultSender);
    if (!resolvedFrom) {
        return { ok: false, status: 400, message: 'Unauthorized sender address' };
    }

    const cleanSubject = stripHeaderNewlines(subject);
    if (!cleanSubject || cleanSubject.length > 200) {
        return { ok: false, status: 400, message: 'Valid email subject is required (max 200 chars)' };
    }

    if (typeof html !== 'string' || !html.trim()) {
        return { ok: false, status: 400, message: 'Email HTML body is required' };
    }
    if (html.length > 200_000) {
        return { ok: false, status: 413, message: 'Email HTML body exceeds 200KB limit' };
    }

    if (type === 'bulk') {
        if (!Array.isArray(studentsList) || studentsList.length === 0) {
            return { ok: false, status: 400, message: 'No students provided for bulk email' };
        }
        if (studentsList.length > 100) {
            return { ok: false, status: 400, message: 'Bulk batch size cannot exceed 100 recipients' };
        }
        const normalizedStudents = [];
        for (const item of studentsList) {
            if (!item || typeof item !== 'object' || !isValidEmail(item.email)) {
                return { ok: false, status: 400, message: 'Invalid recipient email in bulk list' };
            }
            normalizedStudents.push({
                email: item.email.trim(),
                name: escapeHtml(stripHeaderNewlines(item.name || 'Student').slice(0, 80))
            });
        }
        return {
            ok: true,
            mode: 'bulk',
            fromEmail: resolvedFrom,
            subject: cleanSubject,
            html,
            studentsList: normalizedStudents
        };
    }

    const recipient = typeof toEmail === 'string' && toEmail.trim() ? toEmail.trim() : (typeof email === 'string' ? email.trim() : '');
    if (!isValidEmail(recipient)) {
        return { ok: false, status: 400, message: 'Valid recipient email is required' };
    }

    return {
        ok: true,
        mode: 'single',
        fromEmail: resolvedFrom,
        hasExplicitFrom: Boolean(fromEmail),
        toEmail: recipient,
        name: escapeHtml(stripHeaderNewlines(name || 'Student').slice(0, 80)),
        subject: cleanSubject,
        html
    };
}

module.exports = {
    DEFAULT_ADMIN_EMAILS,
    parseCsvList,
    isAdminEmail,
    isValidEmail,
    stripHeaderNewlines,
    escapeHtml,
    isOriginAllowed,
    createRateLimiter,
    resolveSenderEmail,
    validateEmailPayload
};
