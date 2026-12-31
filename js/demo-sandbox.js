// js/demo-sandbox.js — Pure deterministic data and logic for Read-Only Interactive Demo Mode

export const DEMO_MISSIONS = [
    {
        id: 1,
        badge: "Demo • HTML",
        title: "1.1: The Action Button",
        desc: "Create a clickable <button>Click Me</button> element inside the editor and click Run Code.",
        starter: "<button>Click Me</button>",
        check: (code) => typeof code === 'string' && /<button[\s>][\s\S]*<\/button>/i.test(code)
    },
    {
        id: 2,
        badge: "Demo • Typography",
        title: "1.2: Hero Heading",
        desc: "Render a main heading using <h1>Build with UniBolt</h1>.",
        starter: "<h1>Build with UniBolt</h1>",
        check: (code) => typeof code === 'string' && /<h1[\s>][\s\S]*<\/h1>/i.test(code)
    },
    {
        id: 3,
        badge: "Demo • Styling",
        title: "2.1: Neon Accent Card",
        desc: "Style a card with CSS color or background properties using a <style> block.",
        starter: "<style>\n  body { background: #0f172a; color: #38bdf8; font-family: sans-serif; }\n  .card { padding: 16px; border: 1px solid #38bdf8; border-radius: 10px; }\n</style>\n<div class=\"card\">UniBolt Demo Card</div>",
        check: (code) => typeof code === 'string' && /color\s*:/i.test(code) && /background/i.test(code)
    },
    {
        id: 4,
        badge: "Demo • Interactive JS",
        title: "3.1: Live Click Counter",
        desc: "Include a <script> tag or onclick handler that reacts to a user click.",
        starter: "<button onclick=\"this.innerText='Boosted! +5 XP'\">Click to Boost</button>",
        check: (code) => typeof code === 'string' && (/<script[\s>]/i.test(code) || /onclick\s*=/i.test(code))
    }
];

export function getDemoDashboardData() {
    return {
        name: "Alex Mercer (Demo)",
        avatarIcon: "A",
        xp: 1250,
        streak: 7,
        rank: "#4",
        topPct: "1",
        completedTasksCount: 18,
        totalTasks: 100,
        level: 4,
        certs: 1,
        dailyDayLabel: "Day 19",
        notifications: [
            {
                message: "Demo Mode active: try Code Arena missions without an account!",
                date: "Today"
            },
            {
                message: "You completed Day 18 CSS Grid Challenge (+25 XP).",
                date: "Yesterday"
            }
        ]
    };
}

export function getDemoAIData() {
    return {
        name: "Priya Nair (Demo)",
        avatarIcon: "🤖",
        xp: 1640,
        streak: 11,
        rank: "#2",
        topPct: "1",
        completedTasksCount: 24,
        level: 5,
        certs: 1,
        dailyDayLabel: "Day 25",
        notifications: [
            {
                message: "Demo AI Nexus active: explore ML pipeline, notebooks & datasets.",
                date: "Today"
            },
            {
                message: "Random Forest baseline achieved 92.4% validation accuracy.",
                date: "Yesterday"
            }
        ]
    };
}

export function getDemoAppData() {
    return {
        name: "Rohan Verma (Demo)",
        avatarIcon: "R",
        xp: 1480,
        streak: 9,
        rank: "#3",
        topPct: "2",
        completedTasksCount: 21,
        level: 4,
        certs: 2,
        dailyDayLabel: "Day 22",
        notifications: [
            {
                message: "Demo App Studio active: preview Flutter targets & release steps.",
                date: "Today"
            },
            {
                message: "APK build v1.2 passed Android emulator smoke checks.",
                date: "Yesterday"
            }
        ]
    };
}

export function isDemoModeUrl(search = '') {
    try {
        const params = new URLSearchParams(search);
        return params.get('demo') === '1' || params.get('demo') === 'true';
    } catch {
        return false;
    }
}

export function evaluateDemoMission(missionIndex, code) {
    const safeIndex = Number.isInteger(missionIndex) && missionIndex >= 0
        ? missionIndex % DEMO_MISSIONS.length
        : 0;
    const mission = DEMO_MISSIONS[safeIndex];
    const passed = Boolean(mission && mission.check(String(code || '')));
    return {
        mission,
        passed,
        xpAwarded: passed ? 5 : 0
    };
}

export function advanceDemoState(state, xpAwarded = 5) {
    const currentIndex = Number.isInteger(state?.index) ? state.index : 0;
    const currentXp = Number.isFinite(state?.demoXp) ? state.demoXp : 1250;
    const completed = Number.isInteger(state?.completedCount) ? state.completedCount : 0;
    return {
        index: (currentIndex + 1) % DEMO_MISSIONS.length,
        demoXp: currentXp + xpAwarded,
        completedCount: completed + 1
    };
}
