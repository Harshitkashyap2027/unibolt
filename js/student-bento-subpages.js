/* =================================================================
   UniBolt Student Bento — Sub-Pages Enhancer
   - Subtle pointer 3D tilt on display cards (skips inputs/editors)
   - Injects clean Back-to-Dashboard bar on standalone doc/guide pages
   - Ensures mobile sidebar drawer always works across legacy pages
   ================================================================= */

(function () {
    "use strict";

    function getTrackInfo() {
        const cls = document.body.classList;
        if (cls.contains("theme-ai")) {
            return { href: "AI.html", label: "AI Dashboard", badge: "AI & Data Science" };
        }
        if (cls.contains("theme-app")) {
            return { href: "APP.html", label: "App Studio", badge: "App Development" };
        }
        return { href: "dashboard.html", label: "Web Dashboard", badge: "Full Stack Web" };
    }

    // 1. Standalone doc/guide top navigation bar
    function initDocTopbar() {
        if (!document.body.classList.contains("bento-doc")) return;
        if (document.querySelector(".bento-doc-topbar")) return;
        const info = getTrackInfo();
        const isDemo = new URLSearchParams(window.location.search).get("demo") === "1";
        const targetHref = isDemo ? `${info.href}?demo=1` : info.href;

        const bar = document.createElement("nav");
        bar.className = "bento-doc-topbar";
        bar.setAttribute("aria-label", "Course navigation");
        bar.innerHTML = `
            <a href="${targetHref}" class="bento-doc-back">
                <i class="fa-solid fa-arrow-left"></i> Back to ${info.label}
            </a>
            <span class="bento-doc-pill">${info.badge}</span>
        `;
        document.body.prepend(bar);
    }

    // 2. Ensure mobile sidebar drawer toggle works on every shell sub-page
    function initMobileDrawer() {
        if (document.body.classList.contains("bento-doc")) return;
        const sidebar = document.querySelector(".sidebar");
        if (!sidebar) return;

        let overlay = document.getElementById("sidebar-overlay") || document.querySelector(".sidebar-overlay");
        if (!overlay) {
            overlay = document.createElement("div");
            overlay.id = "sidebar-overlay";
            overlay.className = "bento-auto-overlay";
            document.body.appendChild(overlay);
        }

        const closeDrawer = () => {
            sidebar.classList.remove("active", "open");
            overlay.classList.remove("active");
        };

        const toggleDrawer = () => {
            const isOpen = sidebar.classList.toggle("active");
            sidebar.classList.toggle("open", isOpen);
            overlay.classList.toggle("active", isOpen);
        };

        if (typeof window.toggleMobileSidebar !== "function") {
            window.toggleMobileSidebar = toggleDrawer;
        }
        overlay.addEventListener("click", closeDrawer);

        // If page has no visible mobile hamburger button, add a floating pill toggle
        const hasToggle = document.querySelector(".mobile-menu-toggle, .menu-btn, [onclick*='toggleMobileSidebar'], [onclick*='toggleSidebar']");
        if (!hasToggle) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "bento-auto-menu-btn";
            btn.setAttribute("aria-label", "Open Course Menu");
            btn.innerHTML = '<i class="fa-solid fa-bars"></i>';
            btn.addEventListener("click", toggleDrawer);
            document.body.appendChild(btn);
        }
    }

    // 3. Subtle 3D Tilt on Bento display cards only (never editors/forms/tables)
    function initCard3D() {
        const fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
        const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!fine || reduced) return;

        const selector = ".bento-card, .podium-card, .fame-card, .resource-card, .dataset-card, .app-card, .component-card, .widget-card";
        document.querySelectorAll(selector).forEach((el) => {
            el.addEventListener("pointermove", (e) => {
                if (e.target && e.target.closest("input, textarea, select, button")) return;
                const r = el.getBoundingClientRect();
                if (!r.width || !r.height) return;
                const px = (e.clientX - r.left) / r.width;
                const py = (e.clientY - r.top) / r.height;
                const rx = (0.5 - py) * 4;
                const ry = (px - 0.5) * 4;
                el.style.setProperty("--bento-rx", `${rx.toFixed(2)}deg`);
                el.style.setProperty("--bento-ry", `${ry.toFixed(2)}deg`);
            });
            el.addEventListener("pointerleave", () => {
                el.style.setProperty("--bento-rx", "0deg");
                el.style.setProperty("--bento-ry", "0deg");
            });
        });
    }

    // 4. Preserve ?demo=1 back-link on dashboard sidebar links
    function preserveDemoLinks() {
        if (new URLSearchParams(window.location.search).get("demo") !== "1") return;
        document.querySelectorAll('a[href="dashboard.html"], a[href="AI.html"], a[href="APP.html"], a[href="arena.html"]').forEach((a) => {
            const href = a.getAttribute("href");
            if (href && !href.includes("demo=")) {
                a.setAttribute("href", `${href}?demo=1`);
            }
        });
    }

    function boot() {
        initDocTopbar();
        initMobileDrawer();
        initCard3D();
        preserveDemoLinks();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
