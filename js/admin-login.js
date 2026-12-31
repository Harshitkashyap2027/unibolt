import { auth, ADMIN_EMAILS } from "./firebase-config.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// --- LOGIN LOGIC ---
const form = document.getElementById("admin-login-form");
const emailInp = document.getElementById("adm-email");
const passInp = document.getElementById("adm-pass");
const btn = document.getElementById("login-btn");
const errorMsg = document.getElementById("error-msg");

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorMsg.style.display = "none";
    btn.innerText = "Verifying...";
    btn.disabled = true;

    const email = emailInp.value.trim().toLowerCase();
    const pass = passInp.value;

    // 1. Pre-Check: Is this an authorized admin email?
    if (!ADMIN_EMAILS.includes(email)) {
        showError("Unauthorized ID");
        return;
    }

    try {
        // 2. Firebase Auth
        await signInWithEmailAndPassword(auth, email, pass);
        
        // 3. Success -> Redirect
        btn.style.background = "#10b981";
        btn.innerText = "Access Granted";
        setTimeout(() => {
            window.location.href = "admin.html";
        }, 800);

    } catch (error) {
        console.error(error);
        showError("Invalid Credentials");
    }
});

function showError(msg) {
    errorMsg.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${msg}`;
    errorMsg.style.display = "block";
    btn.innerText = "Authenticate";
    btn.disabled = false;
    
    // Shake effect
    const card = document.querySelector(".admin-card");
    card.style.animation = "shake 0.3s";
    setTimeout(() => card.style.animation = "", 300);
}

// Add shake animation to CSS dynamically
const style = document.createElement('style');
style.innerHTML = `
@keyframes shake {
  0% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  50% { transform: translateX(5px); }
  75% { transform: translateX(-5px); }
  100% { transform: translateX(0); }
}`;
document.head.appendChild(style);