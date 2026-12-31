/* =========================================================
   UniBolt Student Bento — Interactive 3D Widget Engine
   Zero external deps. Respects reduced-motion & touch devices.
   ========================================================= */

(function () {
    "use strict";

    // --- 1. Subtle Apple iPhone 3D Tilt & Specular Sheen ---
    function initStudentBento3D() {
        const supportsFinePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
        const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!supportsFinePointer || prefersReduced) return;

        const widgets = document.querySelectorAll(".bento-grid .card, .bento-grid .bento-widget");
        widgets.forEach((card) => {
            card.addEventListener("pointermove", (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const px = x / rect.width;
                const py = y / rect.height;

                const maxTilt = card.classList.contains("card-hero") ? 3.2 : 4.2;
                const rx = (0.5 - py) * maxTilt;
                const ry = (px - 0.5) * maxTilt;

                card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
                card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
                card.style.setProperty("--bento-rx", `${rx.toFixed(2)}deg`);
                card.style.setProperty("--bento-ry", `${ry.toFixed(2)}deg`);
                card.style.setProperty("--sheen-opacity", "1");
            });

            card.addEventListener("pointerleave", () => {
                card.style.setProperty("--bento-rx", "0deg");
                card.style.setProperty("--bento-ry", "0deg");
                card.style.setProperty("--sheen-opacity", "0");
            });
        });
    }

    // --- 2. Toast helper (no window.alert) ---
    function showBentoToast(message) {
        let toast = document.getElementById("bento-toast");
        if (!toast) {
            toast = document.createElement("div");
            toast.id = "bento-toast";
            toast.className = "bento-toast";
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.add("show");
        clearTimeout(toast._hideTimer);
        toast._hideTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, 2400);
    }
    window.showBentoToast = showBentoToast;

    // --- 3. Course-Scoped Interactive Sprint Checklist ---
    function initSprintChecklists() {
        document.querySelectorAll("[data-sprint-key]").forEach((listEl) => {
            const storageKey = `unibolt_sprint_${listEl.getAttribute("data-sprint-key")}`;
            const countTargetId = listEl.getAttribute("data-sprint-counter");
            const barTargetId = listEl.getAttribute("data-sprint-bar");
            let saved = {};
            try {
                saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
            } catch (_) {
                saved = {};
            }

            const items = Array.from(listEl.querySelectorAll(".sprint-item"));

            const syncUI = () => {
                let doneCount = 0;
                items.forEach((btn, idx) => {
                    const id = btn.getAttribute("data-item-id") || String(idx);
                    const isDone = Boolean(saved[id]);
                    btn.classList.toggle("done", isDone);
                    btn.setAttribute("aria-pressed", String(isDone));
                    if (isDone) doneCount++;
                });
                const counterEl = countTargetId ? document.getElementById(countTargetId) : null;
                if (counterEl) counterEl.textContent = `${doneCount}/${items.length} Done`;
                const barEl = barTargetId ? document.getElementById(barTargetId) : null;
                if (barEl) {
                    const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
                    barEl.style.width = `${pct}%`;
                }
            };

            items.forEach((btn, idx) => {
                const id = btn.getAttribute("data-item-id") || String(idx);
                btn.addEventListener("click", () => {
                    saved[id] = !saved[id];
                    try {
                        localStorage.setItem(storageKey, JSON.stringify(saved));
                    } catch (_) {}
                    syncUI();
                    showBentoToast(saved[id] ? "Milestone checked off" : "Milestone reopened");
                });
            });

            syncUI();
        });
    }

    // --- 4. App Dev Target Switcher (iOS / Android widget) ---
    function initPlatformToggle() {
        const toggles = document.querySelectorAll("[data-platform-toggle]");
        toggles.forEach((group) => {
            const buttons = group.querySelectorAll("button[data-target]");
            const targetCards = document.querySelectorAll(".device-card[data-platform]");
            buttons.forEach((btn) => {
                btn.addEventListener("click", () => {
                    const chosen = btn.getAttribute("data-target");
                    buttons.forEach((b) => b.classList.toggle("active", b === btn));
                    targetCards.forEach((card) => {
                        const match = chosen === "both" || card.getAttribute("data-platform") === chosen;
                        card.classList.toggle("selected", match);
                    });
                });
            });
        });
    }

    // --- 5. Mobile Sidebar Toggle & Click-Outside Helpers ---
    window.toggleMobileSidebar = function () {
        const sidebar = document.getElementById("mobile-sidebar");
        const overlay = document.getElementById("sidebar-overlay");
        if (sidebar) sidebar.classList.toggle("active");
        if (overlay) overlay.classList.toggle("active");
    };

    function initOutsideClick() {
        document.addEventListener("click", (e) => {
            const dropdown = document.getElementById("notif-dropdown");
            if (!dropdown || dropdown.classList.contains("hidden")) return;
            const insideDropdown = dropdown.contains(e.target);
            const isTrigger = e.target.closest(".notif-trigger") || e.target.closest(".notification-btn");
            if (!insideDropdown && !isTrigger) {
                dropdown.classList.add("hidden");
            }
        });
    }

    // --- 6. Current Date Label ---
    function initDateLabel() {
        const dateEl = document.getElementById("current-date-label");
        if (dateEl && !dateEl.textContent.trim()) {
            dateEl.textContent = new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric"
            });
        }
    }

    // --- 7. Boot ---
    function boot() {
        initStudentBento3D();
        initSprintChecklists();
        initPlatformToggle();
        initOutsideClick();
        initDateLabel();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
