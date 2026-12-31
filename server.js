// server.js

const express = require('express');
const nodemailer = require('nodemailer');
const bodyParser = require('body-parser');
const path = require('path');
const { initializeApp, getApps, getApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
require('dotenv').config();

const {
    DEFAULT_ADMIN_EMAILS,
    parseCsvList,
    isAdminEmail,
    isOriginAllowed,
    createRateLimiter,
    validateEmailPayload
} = require('./lib/security');

const app = express();
app.set('trust proxy', true);
app.use(bodyParser.json({ limit: '1mb' }));

// --- CONFIGURATION ---
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ZOHO_USER = process.env.ZOHO_USER || 'admin@unibolt.in';
const ZOHO_PASS = process.env.ZOHO_PASSWORD;
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'unibolt-f7005';
const ADMIN_EMAILS = parseCsvList(process.env.ADMIN_EMAILS, DEFAULT_ADMIN_EMAILS);

// --- FIREBASE ADMIN (ID Token Verification Only — No IAM Required) ---
const firebaseAdminApp = getApps().length
    ? getApp()
    : initializeApp({ projectId: FIREBASE_PROJECT_ID });
const firebaseAdminAuth = getAuth(firebaseAdminApp);

// --- RATE LIMITERS ---
const ipRateLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30 });
const adminRateLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 20 });

// --- EMAIL TRANSPORTER ---
if (!ZOHO_PASS) {
    console.warn('⚠️ ZOHO_PASSWORD environment variable is not set. Email sending is disabled until configured.');
}

const transporter = ZOHO_PASS
    ? nodemailer.createTransport({
          host: 'smtp.zoho.in',
          port: 465,
          secure: true,
          auth: {
              user: ZOHO_USER,
              pass: ZOHO_PASS
          }
      })
    : null;

// --- SECURITY HEADERS ---
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});

// --- STRICT ORIGIN CORS FOR /api/* ---
app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;

    if (!isOriginAllowed(origin, hostHeader, process.env.ALLOWED_ORIGINS)) {
        return res.status(403).json({ success: false, message: 'Origin not allowed' });
    }

    if (origin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }

    if (req.method === 'OPTIONS') {
        return res.status(204).end();
    }
    next();
});

// --- FIREBASE ADMIN AUTH MIDDLEWARE ---
async function requireFirebaseAdmin(req, res, next) {
    const ipLimit = ipRateLimiter.check(req.ip);
    if (!ipLimit.allowed) {
        return res.status(429).json({ success: false, message: 'Too many requests. Please try again later.' });
    }

    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: 'Unauthorized: Missing Authorization Bearer token.' });
    }

    const idToken = authHeader.slice(7).trim();
    if (!idToken) {
        return res.status(401).json({ success: false, message: 'Unauthorized: Empty Bearer token.' });
    }

    try {
        const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
        const hasAdminClaim = decoded.admin === true || decoded.role === 'admin';
        if (!hasAdminClaim && !isAdminEmail(decoded.email, ADMIN_EMAILS)) {
            return res.status(403).json({ success: false, message: 'Forbidden: Admin access required.' });
        }

        const uidLimit = adminRateLimiter.check(decoded.uid);
        if (!uidLimit.allowed) {
            return res.status(429).json({ success: false, message: 'Rate limit exceeded. Please slow down.' });
        }

        req.adminUser = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ success: false, message: 'Unauthorized: Invalid or expired Firebase token.' });
    }
}

// --- API ROUTE: SEND EMAIL (ADMIN PROTECTED) ---
app.post('/api/send-email', requireFirebaseAdmin, async (req, res) => {
    const validation = validateEmailPayload(req.body, ZOHO_USER);
    if (!validation.ok) {
        return res.status(validation.status).json({ success: false, message: validation.message });
    }

    if (!transporter) {
        return res.status(503).json({
            success: false,
            message: 'Email service unavailable: ZOHO_PASSWORD environment variable is not configured.'
        });
    }

    try {
        if (validation.mode === 'bulk') {
            console.log(`🚀 Admin ${req.adminUser.email} sending bulk email to ${validation.studentsList.length} students`);
            for (const student of validation.studentsList) {
                await transporter.sendMail({
                    from: `"UniBolt Admin" <${ZOHO_USER}>`,
                    to: student.email,
                    subject: validation.subject,
                    html: `
                        <div style="font-family: Arial; padding: 20px; background: #f4f6f8;">
                            <div style="background: white; padding: 30px; border-radius: 10px;">
                                <h2 style="color: #0f172a;">Hello ${student.name},</h2>
                                ${validation.html}
                                <hr style="margin-top:20px; border:0; border-top:1px solid #eee;">
                                <p style="font-size: 12px; color: #888;">UniBolt Admin Team</p>
                            </div>
                        </div>
                    `
                });
            }
            return res.json({ success: true, message: `Sent to ${validation.studentsList.length} students` });
        }

        let senderName = 'UniBolt Team';
        if (validation.fromEmail.includes('support')) senderName = 'UniBolt Support';
        else if (validation.fromEmail.includes('info')) senderName = 'UniBolt Info';
        else if (validation.fromEmail.includes('careers')) senderName = 'UniBolt Careers';
        else if (validation.fromEmail.includes('admin')) senderName = 'Harshit (UniBolt Admin)';

        const bodyHtml = validation.hasExplicitFrom
            ? validation.html
            : `
                <div style="font-family: Arial; padding: 20px; background: #f4f6f8;">
                    <div style="background: white; padding: 30px; border-radius: 10px;">
                        <h2 style="color: #0f172a;">Hello ${validation.name},</h2>
                        ${validation.html}
                    </div>
                </div>
            `;

        await transporter.sendMail({
            from: `"${senderName}" <${ZOHO_USER}>`,
            to: validation.toEmail,
            replyTo: validation.fromEmail,
            subject: validation.subject,
            html: bodyHtml
        });
        return res.json({ success: true, message: 'Email Sent Successfully' });
    } catch (error) {
        console.error('❌ Error:', error);
        return res.status(500).json({ success: false, message: 'Failed to send email. Please check mail configuration.' });
    }
});

// --- PROTECT SERVER / CONFIG / INTERNAL FILES FROM STATIC SERVING ---
const BLOCKED_PATHS = new Set([
    '/server.js',
    '/send-email.js',
    '/package.json',
    '/package-lock.json',
    '/firebase.json',
    '/vercel.json',
    '/metadata.json',
    '/rules',
    '/system_context_dump.md',
    '/design.md',
    '/readme.md'
]);

app.use((req, res, next) => {
    const reqPath = req.path.toLowerCase();
    if (
        BLOCKED_PATHS.has(reqPath) ||
        reqPath.startsWith('/.env') ||
        reqPath.startsWith('/.git') ||
        reqPath.startsWith('/.playwright-cli') ||
        reqPath.startsWith('/node_modules') ||
        reqPath.startsWith('/api/') ||
        reqPath.startsWith('/lib/') ||
        reqPath.startsWith('/tests/')
    ) {
        return res.status(404).sendFile(path.join(__dirname, '404.html'));
    }
    next();
});

// --- SERVE STATIC FRONTEND (supports both /public assets and /page or /page.html) ---
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(__dirname, {
    extensions: ['html'],
    index: 'index.html'
}));

// --- 404 FALLBACK ---
app.use((req, res) => {
    res.status(404).sendFile(path.join(__dirname, '404.html'));
});

// --- START SERVER ---
app.listen(PORT, HOST, () => {
    console.log(`✅ Server is running on http://${HOST}:${PORT}`);
});