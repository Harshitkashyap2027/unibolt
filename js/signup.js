import { auth, db } from "./firebase-config.js";
import { createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc, setDoc, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// --- REGISTRATION GATEKEEPER ---
async function checkRegistrationGatekeeper() {
    try {
        const docSnap = await getDoc(doc(db, "platform_settings", "config"));
        if (docSnap.exists() && docSnap.data().allowRegistrations === false) {
            window.location.href = "registration-closed.html";
        }
    } catch {
        // Keep form accessible if settings lookup fails
    }
}
checkRegistrationGatekeeper();

// --- GLOBAL HELPERS ---
window.checkEmpty = function(ids) {
    let isValid = true;
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (!el || !el.value.trim()) {
            if (el) el.classList.add('error');
            isValid = false;
        } else {
            el.classList.remove('error');
        }
    });
    return isValid;
};

window.showWarning = function(msg) {
    const errEl = document.getElementById('error-msg');
    if (errEl) errEl.innerText = msg;
    const modal = document.getElementById('error-modal');
    if (modal) modal.classList.remove('hidden');
};

window.closeModal = function(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('hidden');
};

window.copyMerchantUpi = async function(btn) {
    const upi = "6397774991-2.wallet@phonepe";
    try {
        await navigator.clipboard.writeText(upi);
        if (btn) {
            const orig = btn.innerText;
            btn.innerText = "Copied";
            setTimeout(() => { btn.innerText = orig; }, 1600);
        }
    } catch {
        window.showWarning("UPI ID: " + upi);
    }
};

window.toggleEnrollPassword = function(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isPassword = input.getAttribute('type') === 'password';
    input.setAttribute('type', isPassword ? 'text' : 'password');
    const icon = btn ? btn.querySelector('i') : null;
    if (icon) {
        icon.classList.toggle('fa-eye', isPassword);
        icon.classList.toggle('fa-eye-slash', !isPassword);
    }
};

// --- NAVIGATION ---
window.changeStep = function(stepNum) {
    document.querySelectorAll('.form-step').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.step-item').forEach(el => el.classList.remove('active', 'done'));

    const targetStep = document.getElementById(`step-${stepNum}`);
    if (targetStep) targetStep.classList.add('active');

    for (let i = 1; i <= 3; i++) {
        const ind = document.getElementById(`step-${i}-ind`);
        if (!ind) continue;
        const num = ind.querySelector('.step-num');
        if (num) num.style.background = '';
        if (i < stepNum) ind.classList.add('done');
        else if (i === stepNum) ind.classList.add('active');
    }
};

// --- VALIDATION STEPS ---
window.validateStep1 = function() {
    if (window.checkEmpty(['inp-name', 'inp-phone', 'inp-city', 'inp-state', 'inp-college', 'inp-course'])) {
        window.changeStep(2);
    } else {
        window.showWarning("Please fill in all personal and academic details (including City & State) to proceed.");
    }
};

window.validateStep2 = function() {
    const utr = document.getElementById('inp-txn');
    const errInline = document.getElementById('txn-error');
    const val = (utr ? utr.value : '').trim();
    if (!val || val.length < 12) {
        if (utr) utr.classList.add('error');
        if (errInline) errInline.style.display = 'block';
        window.showWarning("Enter a valid 12-digit UTR / Transaction ID.");
        return;
    }
    if (utr) utr.classList.remove('error');
    if (errInline) errInline.style.display = 'none';
    window.changeStep(3);
};

window.validateStep3 = function() {
    if (!window.checkEmpty(['inp-email', 'inp-pass', 'inp-confirm-pass'])) {
        window.showWarning("All account fields are required.");
        return;
    }
    const p1 = document.getElementById('inp-pass').value;
    const p2 = document.getElementById('inp-confirm-pass').value;

    if (p1.length < 8) {
        document.getElementById('inp-pass').classList.add('error');
        window.showWarning("Password must be at least 8 characters long.");
        return;
    }
    if (p1 !== p2) {
        document.getElementById('inp-confirm-pass').classList.add('error');
        window.showWarning("Passwords do not match.");
        return;
    }
    window.registerUser();
};

window.verifyPayment = function() { window.validateStep2(); };

// --- PAYMENT LOGIC ---
let pendingUpiLink = "";
window.handleAppPayment = function() {
    const upi = document.getElementById('inp-payer-upi').value.trim();
    if (!upi) {
        window.showWarning("Enter your UPI ID first.");
        return;
    }

    const merchantVPA = "6397774991-2.wallet@phonepe";
    const merchantName = "UniBolt";
    const amount = "200";
    pendingUpiLink = `upi://pay?pa=${merchantVPA}&pn=${merchantName}&am=${amount}&cu=INR`;

    window.location.href = pendingUpiLink;
    document.getElementById('payment-modal').classList.remove('hidden');
};

const confirmBtn = document.getElementById('confirm-pay-btn');
if (confirmBtn) {
    confirmBtn.onclick = function() {
        window.location.href = pendingUpiLink;
        setTimeout(() => { window.closeModal('payment-modal'); }, 3000);
    };
}

// --- FIREBASE REGISTRATION (WEB DEV SPECIFIC) ---
window.registerUser = async function() {
    const btn = document.getElementById("btn-submit");
    if (btn) {
        btn.innerText = "Creating Account...";
        btn.disabled = true;
    }

    try {
        const email = document.getElementById('inp-email').value.trim();
        const pass = document.getElementById('inp-pass').value;
        const name = document.getElementById("inp-name").value.trim();

        const userCred = await createUserWithEmailAndPassword(auth, email, pass);
        const user = userCred.user;

        await setDoc(doc(db, "users", user.uid), {
            name,
            phone: document.getElementById("inp-phone").value.trim(),
            email,
            city: document.getElementById("inp-city").value.trim(),
            state: document.getElementById("inp-state").value,
            college: document.getElementById("inp-college").value.trim(),
            year: document.getElementById("inp-year").value,
            degree: document.getElementById("inp-course").value,
            enrolledProgram: "Full Stack Web Development",
            paymentStatus: "Pending",
            transactionId: document.getElementById("inp-txn").value.trim(),
            paymentDate: new Date().toISOString(),
            xp: 0,
            streak: 0,
            role: "student",
            createdAt: new Date(),
            welcomeShown: false,
            notifications: [],
            completedTasks: []
        });

        try {
            let ip = "Unknown";
            let location = "Unknown";
            try {
                const geoResponse = await fetch('https://ipapi.co/json/');
                const geoData = await geoResponse.json();
                ip = geoData.ip || "Unknown";
                location = `${geoData.city || 'Unknown'}, ${geoData.region || 'Unknown'}`;
            } catch {
                // Ignore geolocation lookup failure
            }

            await addDoc(collection(db, "audit_logs"), {
                userName: email,
                role: "Student",
                type: "CREATE",
                message: `New Registration: ${name} enrolled in Full Stack Web Development`,
                ip,
                location,
                userAgent: navigator.userAgent,
                timestamp: serverTimestamp()
            });
        } catch {
            // Audit failure should never block completed registration
        }

        document.getElementById('success-modal').classList.remove('hidden');
    } catch (error) {
        console.error(error);
        let msg = error.message;
        if (error.code === 'auth/email-already-in-use') {
            msg = "This email is already registered. Please sign in instead.";
        }
        window.showWarning("Registration failed: " + msg);
        if (btn) {
            btn.innerHTML = 'Complete Registration <i class="fa-solid fa-check"></i>';
            btn.disabled = false;
        }
    }
};