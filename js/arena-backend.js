import { auth, db } from "./firebase-config.js";
import { doc, getDoc, updateDoc, setDoc, arrayUnion, increment } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
    DEMO_MISSIONS,
    isDemoModeUrl,
    evaluateDemoMission,
    advanceDemoState,
    getDemoDashboardData
} from "./demo-sandbox.js";

// --- 1. GAME CONFIG ---
const DAILY_LIMIT = 5;
const XP_PER_TASK = 5;
const TOTAL_TASKS = 100; // 20 Days * 5 Tasks

// --- 2. MISSION CURRICULUM (Beginner to Advanced) ---
const missions = [
    { id: 1, title: "1.1: The Button", desc: "Create a <button>Click Me</button>", starter: "<button>Click Me</button>", check: c => c.includes("<button") },
    { id: 2, title: "1.2: Headings", desc: "Create an <h1>Hello</h1>", starter: "<h1>Hello</h1>", check: c => c.includes("<h1") },
    { id: 3, title: "1.3: Paragraphs", desc: "Create a <p>Text</p>", starter: "<p>Text</p>", check: c => c.includes("<p") },
    { id: 4, title: "1.4: Images", desc: "Add an <img src='logo.png'>", starter: "<img src='UniBolt.png' alt='UniBolt'>", check: c => c.includes("<img") },
    { id: 5, title: "1.5: Links", desc: "Create an <a href='#'>Link</a>", starter: "<a href='#'>Link</a>", check: c => c.includes("<a") },

    { id: 6, title: "2.1: Text Color", desc: "Set text color to red.", starter: "<style>body{ color: red; }</style>", check: c => c.includes("color:") },
    { id: 7, title: "2.2: Backgrounds", desc: "Set background to #000.", starter: "<style>body{ background: #000; }</style>", check: c => c.includes("background") },
    { id: 8, title: "2.3: Fonts", desc: "Set font-size to 20px.", starter: "<style>p{ font-size: 20px; }</style>", check: c => c.includes("font-size") },
    { id: 9, title: "2.4: Padding", desc: "Add padding: 10px;", starter: "<style>div{ padding: 10px; }</style>", check: c => c.includes("padding") },
    { id: 10, title: "2.5: Margins", desc: "Add margin: 5px;", starter: "<style>div{ margin: 5px; }</style>", check: c => c.includes("margin") },

    { id: 96, title: "20.1: React State", desc: "Use const [val, setVal] = useState(0)", starter: "useState", check: c => c.includes("useState") },
    { id: 97, title: "20.2: useEffect", desc: "Implement useEffect()", starter: "useEffect", check: c => c.includes("useEffect") },
    { id: 98, title: "20.3: Props", desc: "Pass props to a component", starter: "props", check: c => c.includes("props") },
    { id: 99, title: "20.4: Maps", desc: "Use .map() to render list", starter: ".map", check: c => c.includes(".map") },
    { id: 100, title: "20.5: Final Build", desc: "Create a full component export.", starter: "export default", check: c => c.includes("export") },
];

function getMission(index) {
    if (missions[index]) return missions[index];
    return {
        id: index + 1,
        title: `Level ${index + 1}: Practice Drill`,
        desc: "Write a comment with your name to pass.",
        starter: "// Type your name here",
        check: c => c.length > 5
    };
}

// UI Elements
const uiTitle = document.getElementById("task-title");
const uiDesc = document.getElementById("task-desc");
const uiEditor = document.getElementById("code-editor");
const uiConsole = document.getElementById("console-output");
const runBtn = document.getElementById("run-btn");
const badge = document.getElementById("task-badge");
const timerEl = document.getElementById("timer");

// Demo UI Elements
const demoBanner = document.getElementById("demo-arena-banner");
const demoXpCounter = document.getElementById("demo-xp-counter");
const demoMissionSelect = document.getElementById("demo-mission-select");

// Modal Elements
const modal = document.getElementById("result-modal");
const modalIcon = document.getElementById("modal-icon");
const modalTitle = document.getElementById("modal-title");
const modalMsg = document.getElementById("modal-msg");
const modalXP = document.getElementById("modal-xp");
const modalBtn = document.getElementById("modal-btn");

let currentMissionIndex = 0;
let tasksCompletedToday = 0;
let timerInterval;
let isDemoActive = isDemoModeUrl(window.location.search);
let demoState = {
    index: 0,
    demoXp: getDemoDashboardData().xp,
    completedCount: 0
};

function enableDemoSandbox() {
    isDemoActive = true;
    if (demoBanner) demoBanner.style.display = "flex";
    if (demoXpCounter) demoXpCounter.innerText = String(demoState.demoXp);

    // Keep demo parameter on dashboard/arena links
    document.querySelectorAll('a[href="dashboard.html"]').forEach(a => { a.href = "dashboard.html?demo=1"; });
    document.querySelectorAll('a[href="arena.html"]').forEach(a => { a.href = "arena.html?demo=1"; });

    if (demoMissionSelect && demoMissionSelect.options.length === 0) {
        DEMO_MISSIONS.forEach((m, idx) => {
            const opt = document.createElement("option");
            opt.value = String(idx);
            opt.textContent = m.title;
            demoMissionSelect.appendChild(opt);
        });
        demoMissionSelect.addEventListener("change", (e) => {
            demoState.index = Number(e.target.value) || 0;
            loadDemoMissionUI(demoState.index);
        });
    }

    loadDemoMissionUI(demoState.index);
    startTimer(45 * 60);
}

function renderPreview(code) {
    const frame = document.getElementById("preview-frame");
    if (!frame) return;
    frame.srcdoc = `<style>body{background:#f8fafc;color:#111827;font-family:system-ui,sans-serif;margin:14px;}</style>` + (code || "");
}

function loadDemoMissionUI(index) {
    const safeIdx = index % DEMO_MISSIONS.length;
    const mission = DEMO_MISSIONS[safeIdx];
    if (badge) badge.innerText = mission.badge;
    if (uiTitle) uiTitle.innerText = mission.title;
    if (uiDesc) uiDesc.innerText = mission.desc;
    if (uiEditor) uiEditor.value = mission.starter;
    renderPreview(mission.starter);
    if (demoMissionSelect) demoMissionSelect.value = String(safeIdx);
    if (uiConsole) uiConsole.innerHTML = "<span style='color:#94a3b8'>Demo Sandbox ready. Edit code and click Run Code.</span>";
}

// --- 3. LOAD DATA & AUTH STATE ---
onAuthStateChanged(auth, async (user) => {
    if (isDemoModeUrl(window.location.search)) {
        enableDemoSandbox();
        return;
    }

    if (user) {
        isDemoActive = false;
        try {
            const userRef = doc(db, "users", user.uid);
            const docSnap = await getDoc(userRef);
            let data;

            if (docSnap.exists()) {
                data = docSnap.data();
            } else {
                data = { name: "Student", xp: 0, dailyCount: 0, lastActiveDate: new Date().toDateString(), completedTasks: [] };
                await setDoc(userRef, data);
            }

            const todayStr = new Date().toDateString();
            if (data.lastActiveDate !== todayStr) {
                tasksCompletedToday = 0;
                await updateDoc(userRef, { lastActiveDate: todayStr, dailyCount: 0 });
            } else {
                tasksCompletedToday = data.dailyCount || 0;
            }

            const totalFinished = data.completedTasks ? data.completedTasks.length : 0;
            currentMissionIndex = totalFinished;

            if (badge) badge.innerText = `Day ${Math.floor(currentMissionIndex / 5) + 1} • Task ${tasksCompletedToday + 1}/5`;

            if (currentMissionIndex >= TOTAL_TASKS) {
                lockArena("🎉 Course Completed!");
            } else if (tasksCompletedToday >= DAILY_LIMIT) {
                lockArena("⛔ Daily Limit Reached! Come back tomorrow.");
            } else {
                loadMissionUI(currentMissionIndex);
                startTimer(45 * 60);
            }
        } catch (error) { console.error("Error:", error); }
    } else {
        // Fallback for non-logged in visitors: launch interactive Demo Sandbox instead of hanging on save
        enableDemoSandbox();
    }
});

function loadMissionUI(index) {
    const mission = getMission(index);
    if (uiTitle) uiTitle.innerText = mission.title;
    if (uiDesc) uiDesc.innerText = mission.desc;
    if (uiEditor) uiEditor.value = mission.starter;
    renderPreview(mission.starter);
}

function lockArena(msg) {
    if (uiTitle) uiTitle.innerText = "Locked 🔒";
    if (uiDesc) uiDesc.innerText = msg;
    if (uiEditor) { uiEditor.value = "/* Locked */"; uiEditor.disabled = true; }
    if (runBtn) { runBtn.disabled = true; runBtn.innerText = "Locked"; runBtn.style.background = "#333"; }
    if (timerEl) timerEl.innerText = "--:--";
}

function startTimer(duration) {
    let timer = duration, minutes, seconds;
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        minutes = parseInt(timer / 60, 10);
        seconds = parseInt(timer % 60, 10);
        minutes = minutes < 10 ? "0" + minutes : minutes;
        seconds = seconds < 10 ? "0" + seconds : seconds;
        if (timerEl) timerEl.textContent = minutes + ":" + seconds;
        if (--timer < 0) clearInterval(timerInterval);
    }, 1000);
}

// --- 4. POPUP SYSTEM ---
function showResultPopup(isSuccess) {
    modal.classList.remove("hidden");

    if (isSuccess) {
        modalIcon.innerText = "🎉";
        modalTitle.innerText = isDemoActive ? "Demo Challenge Passed!" : "Mission Complete!";
        modalMsg.innerText = isDemoActive
            ? "Sandbox check passed! Enroll to save XP and unlock verified certificates."
            : "Great job! You are getting better.";
        modalXP.innerText = isDemoActive ? `+${XP_PER_TASK} Demo XP` : `+${XP_PER_TASK} XP`;
        modalXP.style.color = "#10b981";

        if (typeof confetti === "function") {
            confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        }

        if (isDemoActive) {
            modalBtn.innerHTML = 'Next Demo Task <i class="fa-solid fa-arrow-right"></i>';
            modalBtn.onclick = () => {
                demoState = advanceDemoState(demoState, XP_PER_TASK);
                if (demoXpCounter) demoXpCounter.innerText = String(demoState.demoXp);
                modal.classList.add("hidden");
                loadDemoMissionUI(demoState.index);
            };
            return;
        }

        modalBtn.innerHTML = 'Continue <i class="fa-solid fa-arrow-right"></i>';
        modalBtn.onclick = () => {
            modalBtn.innerText = "Saving...";
            const mission = getMission(currentMissionIndex);
            saveProgress(mission.id);
        };
    } else {
        modalIcon.innerText = "❌";
        modalTitle.innerText = "Incorrect Code";
        modalMsg.innerText = "Double check the requirements and try again.";
        modalXP.innerText = "0 XP";
        modalXP.style.color = "#ef4444";
        modalBtn.innerHTML = 'Try Again <i class="fa-solid fa-rotate-right"></i>';
        modalBtn.onclick = () => {
            modal.classList.add("hidden");
        };
    }
}

// --- 5. RUN CODE ENGINE ---
if (runBtn) {
    runBtn.addEventListener("click", () => {
        if (!isDemoActive && tasksCompletedToday >= DAILY_LIMIT) return;

        const code = uiEditor.value;
        // Render inside sandboxed iframe via srcdoc (isolates user scripts from parent DOM/auth)
        renderPreview(code);

        uiConsole.innerHTML = "<span style='color: yellow'>Analyzing code...</span>";

        setTimeout(() => {
            const isCorrect = isDemoActive
                ? evaluateDemoMission(demoState.index, code).passed
                : getMission(currentMissionIndex).check(code);

            showResultPopup(isCorrect);

            if (isCorrect) {
                uiConsole.innerHTML = "<strong style='color: #10b981'>✅ Passed</strong>";
            } else {
                uiConsole.innerHTML = "<strong style='color: #ef4444'>❌ Failed</strong>";
            }
        }, 450);
    });
}

// --- 6. SAVE TO DB ---
async function saveProgress(taskID) {
    const user = auth.currentUser;
    if (!user) return;
    const userRef = doc(db, "users", user.uid);
    const todayStr = new Date().toDateString();

    try {
        await updateDoc(userRef, {
            xp: increment(XP_PER_TASK),
            dailyCount: increment(1),
            lastActiveDate: todayStr,
            completedTasks: arrayUnion(taskID)
        });
        window.location.reload();
    } catch (e) {
        console.error("Error saving progress:", e);
    }
}