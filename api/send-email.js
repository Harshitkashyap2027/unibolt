import nodemailer from 'nodemailer';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import security from '../lib/security.js';

const { DEFAULT_ADMIN_EMAILS, parseCsvList, isAdminEmail, validateEmailPayload } = security;

const firebaseProjectId = process.env.FIREBASE_PROJECT_ID || 'unibolt-f7005';
const adminApp = getApps().length ? getApp() : initializeApp({ projectId: firebaseProjectId });
const adminAuth = getAuth(adminApp);
const ADMIN_EMAILS = parseCsvList(process.env.ADMIN_EMAILS, DEFAULT_ADMIN_EMAILS);

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ success: false, message: 'Method Not Allowed' });
    }

    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: 'Unauthorized: Missing Authorization Bearer token.' });
    }

    try {
        const decoded = await adminAuth.verifyIdToken(authHeader.slice(7).trim());
        const hasAdminClaim = decoded.admin === true || decoded.role === 'admin';
        if (!hasAdminClaim && !isAdminEmail(decoded.email, ADMIN_EMAILS)) {
            return res.status(403).json({ success: false, message: 'Forbidden: Admin access required.' });
        }
    } catch {
        return res.status(401).json({ success: false, message: 'Unauthorized: Invalid or expired Firebase token.' });
    }

    const zohoUser = process.env.ZOHO_USER || 'admin@unibolt.in';
    const zohoPass = process.env.ZOHO_PASSWORD;
    if (!zohoPass) {
        return res.status(503).json({ success: false, message: 'Email service unavailable: ZOHO_PASSWORD missing.' });
    }

    const validation = validateEmailPayload(req.body, zohoUser);
    if (!validation.ok) {
        return res.status(validation.status).json({ success: false, message: validation.message });
    }

    const transporter = nodemailer.createTransport({
        host: 'smtp.zoho.in',
        port: 465,
        secure: true,
        auth: { user: zohoUser, pass: zohoPass }
    });

    try {
        if (validation.mode === 'bulk') {
            for (const student of validation.studentsList) {
                await transporter.sendMail({
                    from: `"UniBolt Admin" <${zohoUser}>`,
                    to: student.email,
                    subject: validation.subject,
                    html: `<div style="font-family: Arial; padding: 20px;"><h2>Hello ${student.name},</h2>${validation.html}</div>`
                });
            }
            return res.status(200).json({ success: true, message: `Sent to ${validation.studentsList.length} students` });
        }

        let senderName = 'UniBolt Team';
        if (validation.fromEmail.includes('support')) senderName = 'UniBolt Support';
        else if (validation.fromEmail.includes('info')) senderName = 'UniBolt Info';
        else if (validation.fromEmail.includes('careers')) senderName = 'UniBolt Careers';
        else if (validation.fromEmail.includes('admin')) senderName = 'Harshit (UniBolt Admin)';

        await transporter.sendMail({
            from: `"${senderName}" <${zohoUser}>`,
            to: validation.toEmail,
            replyTo: validation.fromEmail,
            subject: validation.subject,
            html: validation.html
        });

        return res.status(200).json({ success: true, message: `Sent to ${validation.name}` });
    } catch (error) {
        console.error('Email Error:', error);
        return res.status(500).json({ success: false, message: 'Failed to send email.' });
    }
}