import { db, escapeHtml } from "./js/firebase-config.js";
import { collection, query, orderBy, limit, getDocs, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// --- 1. NAVBAR SCROLL EFFECT ---
window.addEventListener("scroll", () => {
    const nav = document.querySelector(".navbar");
    if (!nav) return;
    if (window.scrollY > 50) nav.classList.add("scrolled");
    else nav.classList.remove("scrolled");
});

// --- 2. COUNTER ANIMATION (INTERSECTION OBSERVER) ---
function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}

function animateCounter(counter) {
    if (!counter || counter.dataset.animated === "true") return;
    counter.dataset.animated = "true";

    const rawTarget = Number(counter.getAttribute("data-target") || 0);
    if (!Number.isFinite(rawTarget) || rawTarget <= 0) {
        counter.innerText = String(rawTarget || 0);
        return;
    }

    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        counter.innerText = String(rawTarget);
        return;
    }

    const duration = 1400;
    const startTime = performance.now();

    function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = easeOutCubic(progress);
        counter.innerText = String(Math.round(eased * rawTarget));
        if (progress < 1) {
            requestAnimationFrame(step);
        } else {
            counter.innerText = String(rawTarget);
        }
    }

    requestAnimationFrame(step);
}

function animateCountersInContainer(container) {
    if (!container) return;
    if (container.classList.contains("counter")) {
        animateCounter(container);
        return;
    }
    container.querySelectorAll(".counter").forEach(animateCounter);
}

function initCounterObserver() {
    const containers = Array.from(document.querySelectorAll(".stats-row, .impact-grid"));
    const observedCounters = new Set();
    const targets = [];

    containers.forEach((container) => {
        const nestedCounters = container.querySelectorAll(".counter");
        if (nestedCounters.length) {
            targets.push(container);
            nestedCounters.forEach((c) => observedCounters.add(c));
        }
    });

    document.querySelectorAll(".counter").forEach((counter) => {
        if (!observedCounters.has(counter)) {
            targets.push(counter);
        }
    });

    if (!targets.length) return;

    if (typeof IntersectionObserver === "undefined") {
        targets.forEach(animateCountersInContainer);
        return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            animateCountersInContainer(entry.target);
            obs.unobserve(entry.target);
        });
    }, {
        threshold: 0.15
    });

    targets.forEach((target) => observer.observe(target));
}

// --- 3. FAQ LOADING & ACCORDION ---
const DEFAULT_FAQS = [
    {
        category: "General",
        question: "Do I need any prior coding experience?",
        answer: "Basic familiarity helps, but daily structured tasks guide you step-by-step from fundamentals to real projects."
    },
    {
        category: "Scholarship",
        question: "How does the Scholarship Exam work?",
        answer: "Score 50/50 in the online assessment to unlock a 100% fee scholarship automatically."
    },
    {
        category: "Certificates",
        question: "Are UniBolt certificates verifiable by recruiters?",
        answer: "Yes. Every certificate has a unique ID and QR code backed by our Verify Certificate portal."
    }
];

function bindFaqToggles(container) {
    container.querySelectorAll(".faq-item").forEach((item) => {
        const qBtn = item.querySelector(".question");
        const ans = item.querySelector(".answer");
        const icon = item.querySelector(".question i");
        if (!qBtn || !ans) return;

        qBtn.addEventListener("click", () => {
            const isOpen = ans.classList.contains("open");
            container.querySelectorAll(".answer").forEach((el) => el.classList.remove("open"));
            container.querySelectorAll(".faq-item").forEach((el) => el.classList.remove("active"));
            container.querySelectorAll(".question i").forEach((el) => { el.style.transform = "rotate(0deg)"; });

            if (!isOpen) {
                ans.classList.add("open");
                item.classList.add("active");
                if (icon) icon.style.transform = "rotate(180deg)";
            }
        });
    });
}

function renderFaqItems(container, items) {
    container.innerHTML = "";
    items.forEach((data) => {
        const faqItem = document.createElement("div");
        faqItem.className = "faq-item";
        faqItem.innerHTML = `
            <div class="question">
                <div class="q-meta">
                    <span class="faq-cat-tag">${escapeHtml(data.category || "General")}</span>
                    <span>${escapeHtml(data.question || "")}</span>
                </div>
                <i class="fa-solid fa-chevron-down"></i>
            </div>
            <div class="answer">${escapeHtml(data.answer || "")}</div>
        `;
        container.appendChild(faqItem);
    });
    bindFaqToggles(container);
}

async function loadHomePageFaqs() {
    const container = document.getElementById("faq-container");
    if (!container) return;

    try {
        const snap = await getDocs(query(collection(db, "faqs")));
        if (snap.empty) {
            renderFaqItems(container, DEFAULT_FAQS);
            return;
        }
        const items = [];
        snap.forEach((d) => items.push(d.data()));
        renderFaqItems(container, items);
    } catch {
        renderFaqItems(container, DEFAULT_FAQS);
    }
}

// --- 4. LIVE LEADERBOARD ---
async function updateHomeLeaderboard() {
    const list = document.getElementById("home-lb-list");
    if (!list || !db) return;

    try {
        const q = query(collection(db, "users"), orderBy("xp", "desc"), limit(3));
        const snapshot = await getDocs(q);
        if (snapshot.empty) return;

        list.innerHTML = "";
        let rank = 1;
        snapshot.forEach((userDoc) => {
            const u = userDoc.data();
            const safeName = escapeHtml(u.name || "Student");
            const safeXp = Number(u.xp || 0);
            const initials = escapeHtml((u.avatarIcon || (u.name || "S").slice(0, 2)).toUpperCase());
            const isFirst = rank === 1 ? "first" : "";
            const reward = rank === 1 ? '<div class="reward">🎁 Project Unlocked</div>' : "";

            list.innerHTML += `
                <div class="lb-item ${isFirst}">
                    <div class="rank">${rank}</div>
                    <div class="avatar">${initials}</div>
                    <div class="info">
                        <h4>${safeName}</h4>
                        <small>Score: ${safeXp}</small>
                    </div>
                    ${reward}
                </div>
            `;
            rank++;
        });
    } catch {
        // Keep static fallback entries cleanly
    }
}

// --- 5. SEASONAL THEME ENGINE ---
const SEASON_META = {
    autumn: { icon: "fa-leaf", title: "🍂 AUTUMN AMBITION!", subtitle: "Season of change. Start your internship now." },
    september: { icon: "fa-leaf", title: "🍂 AUTUMN AMBITION!", subtitle: "Season of change. Start your internship now." },
    october: { icon: "fa-leaf", title: "🍂 AUTUMN AMBITION!", subtitle: "Season of change. Start your internship now." },
    november: { icon: "fa-leaf", title: "🍁 PRE-WINTER GRIND!", subtitle: "Ship daily tasks and stay ahead." },
    winter: { icon: "fa-snowflake", title: "❄️ WINTER CODE SPRINT!", subtitle: "Stay sharp and build through the season." },
    december: { icon: "fa-snowflake", title: "❄️ WINTER CODE SPRINT!", subtitle: "Finish the year with verified projects." },
    january: { icon: "fa-snowflake", title: "❄️ NEW YEAR EDITION!", subtitle: "Start your cohort streak strong." },
    monsoon: { icon: "fa-cloud-rain", title: "🌧️ MONSOON BUILD!", subtitle: "Code indoors, ship globally." },
    summer: { icon: "fa-sun", title: "☀️ SUMMER COHORT!", subtitle: "Accelerate your portfolio this break." }
};

function spawnSeasonParticles(season) {
    if (document.getElementById("season-overlay")) return;
    const overlay = document.createElement("div");
    overlay.id = "season-overlay";
    const colors = season.includes("winter") || season === "december" || season === "january"
        ? ["#38bdf8", "#818cf8", "#e0f2fe"]
        : ["#ff9f43", "#ee5253", "#feca57"];

    for (let i = 0; i < 14; i++) {
        const p = document.createElement("div");
        p.className = "falling-particle";
        p.style.left = `${Math.random() * 100}%`;
        p.style.width = `${8 + Math.random() * 6}px`;
        p.style.height = `${8 + Math.random() * 6}px`;
        p.style.background = colors[i % colors.length];
        p.style.clipPath = "polygon(50% 0%, 0% 100%, 100% 100%)";
        p.style.animationDuration = `${8 + Math.random() * 7}s`;
        p.style.animationDelay = `${Math.random() * 4}s`;
        overlay.appendChild(p);
    }
    document.body.appendChild(overlay);
}

async function applySeasonalTheme() {
    if (!document.querySelector(".hero")) return;
    let season = "autumn";
    try {
        const docSnap = await getDoc(doc(db, "platform_settings", "config"));
        if (docSnap.exists() && docSnap.data().season) {
            season = String(docSnap.data().season).toLowerCase();
        }
    } catch {
        // Use default autumn seasonal theme
    }

    document.body.classList.add(`season-${season}`);
    spawnSeasonParticles(season);

    if (!document.getElementById("season-toast") && document.querySelector(".hero-visual")) {
        const meta = SEASON_META[season] || SEASON_META.autumn;
        const toast = document.createElement("div");
        toast.id = "season-toast";
        toast.className = "season-toast";
        toast.innerHTML = `
            <i class="fa-solid ${meta.icon} season-toast-icon"></i>
            <div>
                <strong>${meta.title}</strong>
                <span>${meta.subtitle}</span>
            </div>
        `;
        document.body.appendChild(toast);
    }
}

// --- 6. NAVBAR ENHANCEMENTS & MOBILE MENU ---
function initMobileMenu() {
    const logo = document.querySelector(".navbar .logo");
    if (logo && !logo.closest("a")) {
        logo.addEventListener("click", () => {
            window.location.href = "index.html";
        });
    }

    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".nav-links a").forEach((link) => {
        const href = link.getAttribute("href");
        if (href && href === currentPage) link.classList.add("active");
    });

    const nav = document.querySelector(".navbar");
    const menuBtn = document.querySelector(".menu-btn");
    const navLinks = document.querySelector(".nav-links");
    const navButtons = document.querySelector(".nav-buttons");
    if (!menuBtn || !navLinks) return;

    menuBtn.setAttribute("role", "button");
    menuBtn.setAttribute("tabindex", "0");
    menuBtn.setAttribute("aria-label", "Toggle navigation menu");
    menuBtn.setAttribute("aria-expanded", "false");

    const setMenuOpen = (open) => {
        navLinks.classList.toggle("active", open);
        if (navButtons) navButtons.classList.toggle("active", open);
        if (nav) nav.classList.toggle("menu-open", open);
        menuBtn.setAttribute("aria-expanded", String(open));
        const icon = menuBtn.querySelector("i");
        if (icon) {
            icon.classList.toggle("fa-bars", !open);
            icon.classList.toggle("fa-xmark", open);
        }
    };

    const toggleMenu = () => setMenuOpen(!navLinks.classList.contains("active"));

    menuBtn.addEventListener("click", toggleMenu);
    menuBtn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleMenu();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && navLinks.classList.contains("active")) {
            setMenuOpen(false);
        }
    });

    navLinks.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setMenuOpen(false));
    });
}

// --- 7. APPLE BENTO 3D WIDGET EFFECT ---
function initBentoWidget3D() {
    const cards = document.querySelectorAll(
        ".feat-box, .course-card:not(.disabled-card), .impact-box, .testi-card, .step, .cta-banner"
    );
    if (!cards.length) return;

    cards.forEach((card) => card.classList.add("bento-3d"));

    const finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reducedMotion) return;

    const MAX_TILT = 5.5;

    cards.forEach((card) => {
        let rafId = null;

        card.addEventListener("pointermove", (e) => {
            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => {
                const rect = card.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                const px = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
                const py = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);
                const rx = (0.5 - py) * MAX_TILT * 2;
                const ry = (px - 0.5) * MAX_TILT * 2;

                card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
                card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
                card.style.setProperty("--bento-rx", `${rx.toFixed(2)}deg`);
                card.style.setProperty("--bento-ry", `${ry.toFixed(2)}deg`);
                card.classList.add("is-tilting");
            });
        });

        card.addEventListener("pointerleave", () => {
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            card.classList.remove("is-tilting");
            card.style.setProperty("--bento-rx", "0deg");
            card.style.setProperty("--bento-ry", "0deg");
        });
    });
}

// --- 8. INITIALIZE ---
document.addEventListener("DOMContentLoaded", () => {
    if (typeof window.AOS !== "undefined") {
        window.AOS.init({ duration: 700, once: true });
    }
    initMobileMenu();
    initCounterObserver();
    initBentoWidget3D();
    updateHomeLeaderboard();
    loadHomePageFaqs();
    applySeasonalTheme();
});