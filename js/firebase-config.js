// js/firebase-config.js — Centralized Firebase initialization and shared auth/UI helpers
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCLaf8yGis2vT0DA4HlGlXXBKgFoCNGfDY",
    authDomain: "unibolt-f7005.firebaseapp.com",
    projectId: "unibolt-f7005",
    storageBucket: "unibolt-f7005.firebasestorage.app",
    messagingSenderId: "121987854250",
    appId: "1:121987854250:web:21a9f50aad54b2143a85d3",
    measurementId: "G-21W55ET9E6"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const ADMIN_EMAILS = ['admin@unibolt.in', 'harshit@gmail.com'];

function isAdminUser(user) {
    if (!user || !user.email) return false;
    return ADMIN_EMAILS.includes(user.email.trim().toLowerCase());
}

async function getAuthHeaders(extra = {}) {
    const headers = { 'Content-Type': 'application/json', ...extra };
    const user = auth.currentUser;
    if (user) {
        const token = await user.getIdToken();
        headers.Authorization = `Bearer ${token}`;
    }
    return headers;
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export {
    app,
    auth,
    db,
    firebaseConfig,
    ADMIN_EMAILS,
    isAdminUser,
    getAuthHeaders,
    escapeHtml
};