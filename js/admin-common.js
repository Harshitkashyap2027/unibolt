import { app, auth, db, firebaseConfig, isAdminUser } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// --- EXPORT FOR PAGES ---
export { app, auth, db, firebaseConfig };

// --- 1. AUTH PROTECTION ---
// Kicks user out if not logged in as an admin
onAuthStateChanged(auth, (user) => {
    if (window.__uniboltSigningOut) return;
    if ((!user || !isAdminUser(user)) && !window.location.href.includes("index.html")) {
        window.location.href = "admin-login.html"; // Redirect to admin login
    }
});

// --- 2. LOGOUT FUNCTION ---
const performAdminSignOut = async () => {
    window.__uniboltSigningOut = true;
    try {
        localStorage.removeItem("user_role");
        localStorage.removeItem("admin_session");
        sessionStorage.clear();
        await signOut(auth);
    } catch (err) {
        console.error("Sign out error:", err);
    } finally {
        window.location.replace("admin-login.html");
    }
};
window.logout = performAdminSignOut;
window.signOut = performAdminSignOut;

// --- 3. SIDEBAR HIGHLIGHT ---
// Automatically highlights the active link
document.addEventListener("DOMContentLoaded", () => {
    const path = window.location.pathname.split("/").pop();
    const links = document.querySelectorAll(".nav-item");
    links.forEach(link => {
        if(link.getAttribute("href") === path) {
            link.classList.add("active");
        }
    });
});