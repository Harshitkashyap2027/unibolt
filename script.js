import { auth, db, isAdminUser } from "./js/firebase-config.js";
import { signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc, addDoc, collection, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// --- NEW: AUDIT LOGGING FUNCTION ---
async function logAudit(email, role, type, message) {
    try {
        const response = await fetch('https://ipapi.co/json/');
        const geo = await response.json();
        await addDoc(collection(db, "audit_logs"), {
            userName: email,
            role: role,
            type: type,
            message: message,
            ip: geo.ip,
            location: `${geo.city}, ${geo.region}`,
            userAgent: navigator.userAgent,
            timestamp: serverTimestamp()
        });
    } catch (err) { console.log("Audit failed", err); }
}

// --- UI ELEMENTS ---
const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const courseSelect = document.getElementById('courseSelect');
const courseFieldGroup = document.getElementById('courseFieldGroup');
const loginModeInput = document.getElementById('loginMode');
const authCard = document.getElementById('authCard');
const tabStudent = document.getElementById('tabStudent');
const tabAdmin = document.getElementById('tabAdmin');
const loginHeading = document.getElementById('login-heading');
const loginSubtitle = document.getElementById('login-subtitle');
const emailLabel = document.getElementById('emailLabel');
const loginBtn = document.getElementById('loginBtn');
const btnText = document.getElementById('btnText');
const togglePassword = document.getElementById('togglePassword');

// --- ROLE MODE SWITCHER (Student / Super Admin) ---
let currentMode = "student";

function setLoginMode(mode) {
    currentMode = mode === "admin" ? "admin" : "student";
    const isAdminMode = currentMode === "admin";

    if (loginModeInput) loginModeInput.value = currentMode;
    if (authCard) authCard.classList.toggle("is-admin-mode", isAdminMode);

    if (tabStudent) {
        tabStudent.classList.toggle("active", !isAdminMode);
        tabStudent.setAttribute("aria-selected", String(!isAdminMode));
    }
    if (tabAdmin) {
        tabAdmin.classList.toggle("active", isAdminMode);
        tabAdmin.setAttribute("aria-selected", String(isAdminMode));
    }

    if (courseFieldGroup) courseFieldGroup.classList.toggle("hidden-field", isAdminMode);
    if (courseSelect) courseSelect.required = !isAdminMode;

    if (loginHeading) loginHeading.innerText = isAdminMode ? "Super Admin Sign In" : "Student Sign In";
    if (loginSubtitle) {
        loginSubtitle.innerText = isAdminMode
            ? "Authorized administrator access to the UniBolt control console."
            : "Choose your enrolled program track and enter your account credentials.";
    }
    if (emailLabel) emailLabel.innerText = isAdminMode ? "Admin Email" : "Student Email";
    if (emailInput) emailInput.placeholder = isAdminMode ? "admin@unibolt.in" : "student@college.edu";
    if (btnText) btnText.innerText = isAdminMode ? "Enter Admin Console" : "Access Dashboard";
}

if (tabStudent && tabAdmin) {
    tabStudent.addEventListener("click", () => setLoginMode("student"));
    tabAdmin.addEventListener("click", () => setLoginMode("admin"));
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "admin") setLoginMode("admin");
}

// --- COURSE MAPPING (DB String -> Redirect Code) ---
const COURSE_MAP = {
    "Full Stack Web Development": "web",
    "AI & Data Science": "ai",
    "App Development": "app"
};

// --- LOGIN LOGIC ---
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const selectedDropdownValue = courseSelect ? courseSelect.value : "";
    const isAdminMode = currentMode === "admin";
    const resetLabel = isAdminMode ? "Enter Admin Console" : "Access Dashboard";

    // 1. Validation
    if (!isAdminMode && !selectedDropdownValue) {
        showToast("Action Required", "Please select your course domain.", "error");
        return;
    }

    // 2. UI Loading
    btnText.innerText = isAdminMode ? "Verifying Admin..." : "Authenticating...";
    loginBtn.style.opacity = "0.7";
    loginBtn.disabled = true;

    try {
        // 3. Firebase Auth
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // 4. Super Admin / Admin Verification (Mode switch OR authorized admin email)
        let hasAdminClaim = false;
        if (isAdminMode || isAdminUser(user)) {
            try {
                const tokenResult = await user.getIdTokenResult();
                hasAdminClaim = tokenResult.claims?.admin === true || tokenResult.claims?.role === "admin";
            } catch {
                hasAdminClaim = false;
            }
        }

        const isAuthorizedAdmin = isAdminUser(user) || hasAdminClaim;

        if (isAdminMode) {
            if (!isAuthorizedAdmin) {
                await logAudit(email, "Super Admin", "SECURITY_ALERT", "Unauthorized Super Admin portal login attempt");
                throw new Error("Access Denied! This account is not authorized as a Super Admin.");
            }
            await logAudit(email, "Super Admin", "LOGIN", "Super Admin accessed the console via login portal");
            showToast("Admin Verified", "Opening UniBolt Admin Console...", "success");
            setTimeout(() => {
                window.location.href = "admin.html";
            }, 900);
            return;
        }

        if (isAuthorizedAdmin) {
            await logAudit(email, "Admin", "LOGIN", "Master Admin accessed the console");
            window.location.href = "admin.html";
            return;
        }

        // 5. Fetch Student User Data
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const userData = docSnap.data();
            const enrolledString = userData.enrolledProgram;
            const userCourseCode = COURSE_MAP[enrolledString];

            // Check 1: Course Mismatch
            if (userCourseCode !== selectedDropdownValue) {
                await logAudit(email, "Student", "SECURITY_ALERT", `Course Mismatch: Tried to enter ${selectedDropdownValue} but is enrolled in ${enrolledString}`);
                throw new Error(`Access Denied! You are enrolled in ${enrolledString}, not the selected course.`);
            }

            await logAudit(email, "Student", "LOGIN", `Successful login to ${enrolledString} Dashboard`);
            showToast("Access Granted", "Redirecting to your dashboard...", "success");
            
            setTimeout(() => {
                if (userCourseCode === 'web') window.location.href = "dashboard.html";
                else if (userCourseCode === 'ai') window.location.href = "AI.html";
                else if (userCourseCode === 'app') window.location.href = "APP.html";
                else window.location.href = "dashboard.html";
            }, 1500);

        } else {
            throw new Error("Student record not found. Please register first.");
        }

    } catch (error) {
        let msg = "Invalid Email or Password.";
        
        if (error.message.includes("Access Denied")) msg = error.message;
        else if (error.message.includes("Student record")) msg = error.message;
        else if (error.code === "auth/invalid-credential") msg = "Incorrect email or password.";
        else if (error.code === "auth/too-many-requests") msg = "Too many failed attempts. Try later.";
        else if (error.code === "auth/user-not-found") msg = "No account found with this email.";
        
        await logAudit(email || "Unknown", isAdminMode ? "Super Admin" : "Student", "LOGIN_FAILED", msg);
        showToast("Login Failed", msg, "error");
        
        btnText.innerText = resetLabel;
        loginBtn.style.opacity = "1";
        loginBtn.disabled = false;
        
        signOut(auth);
    }
});

// --- HELPER FUNCTIONS ---

// Toast Notification
function showToast(title, message, type) {
    const toast = document.getElementById('toast');
    if(!toast) return alert(message); // Fallback

    const titleEl = document.getElementById('toast-title');
    const msgEl = document.getElementById('toast-msg');
    const iconEl = toast.querySelector('.toast-icon i');

    titleEl.innerText = title;
    msgEl.innerText = message;

    if (type === "success") {
        toast.classList.add("success");
        if(iconEl) iconEl.className = "fa-solid fa-circle-check";
    } else {
        toast.classList.remove("success");
        if(iconEl) iconEl.className = "fa-solid fa-triangle-exclamation";
    }

    toast.classList.remove("hidden");
    setTimeout(() => {
        toast.classList.add("hidden");
    }, 4000);
}

// Toggle Password
if (togglePassword) {
    togglePassword.addEventListener('click', function () {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        const iconTarget = this.tagName === 'I' ? this : this.querySelector('i');
        if (iconTarget) {
            iconTarget.classList.toggle('fa-eye');
            iconTarget.classList.toggle('fa-eye-slash');
        }
    });
}