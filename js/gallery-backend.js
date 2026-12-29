import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCLaf8yGis2vT0DA4HlGlXXBKgFoCNGfDY",
    authDomain: "unibolt-f7005.firebaseapp.com",
    projectId: "unibolt-f7005",
    storageBucket: "unibolt-f7005.appspot.com",
    messagingSenderId: "121987854250",
    appId: "1:121987854250:web:21a9f50aad54b2143a85d3"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentTrack = "AI"; 

onAuthStateChanged(auth, async (user) => {
    if (user) await loadHallOfFame(user.uid);
    else window.location.href = "login.html";
});

async function loadHallOfFame(uid) {
    try {
        const userRef = doc(db, "users", uid);
        const docSnap = await getDoc(userRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            
            // --- NEW: AUTO-SAVE CERTIFICATE ID TO FIRESTORE ---
            const expectedId = "UB-" + uid.substring(0,8).toUpperCase();
            if (data.certificateCode !== expectedId) {
                await updateDoc(userRef, { certificateCode: expectedId });
            }
            // --------------------------------------------------

            updateGalleryUI(data, uid);
        }
    } catch (e) { console.error(e); }
}

function updateGalleryUI(data, uid) {
    // 1. Fill Names
    document.querySelectorAll("#cert-name, #offer-name").forEach(el => el.innerText = data.name || "Student");

    // --- DATE LOGIC ---
    const startDate = data.createdAt && data.createdAt.toDate ? data.createdAt.toDate() : new Date();
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + 1);

    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    const strStart = startDate.toLocaleDateString('en-US', options);
    const strEnd = endDate.toLocaleDateString('en-US', options);

    const certStartEl = document.getElementById("cert-start-date");
    const certEndEl = document.getElementById("cert-end-date");
    const certIssuedEl = document.getElementById("cert-issued-date");
    
    if(certStartEl) certStartEl.innerText = strStart;
    if(certEndEl) certEndEl.innerText = strEnd;
    if(certIssuedEl) certIssuedEl.innerText = strEnd;

    const offerDateEl = document.getElementById("offer-date");
    if(offerDateEl) offerDateEl.innerText = strStart;

    // 2. Track Detection
    const path = window.location.pathname;
    const page = path.split("/").pop();
    const dbCourse = (data.course || data.track || "").toLowerCase();

    if (page.includes("aigallery") || path.includes("/AI")) currentTrack = "AI";
    else if (page.includes("gallery") || path.includes("/web")) currentTrack = "WEB";
    else if (path.includes("/app")) currentTrack = "APP";
    else {
        if (dbCourse.includes("web")) currentTrack = "WEB";
        else if (dbCourse.includes("app")) currentTrack = "APP";
    }

    // 3. Customize Advanced Content Text
    let labName, roleText, certBodyText, skillsText;
    if (currentTrack === "WEB") {
        labName = "Advanced Web Engineering Lab";
        roleText = "Full-Stack Software Engineer Intern";
        certBodyText = "Awarded for demonstrating exceptional proficiency in Full-Stack Web Engineering. The candidate has successfully architected, developed, and deployed scalable web applications leveraging modern frameworks, RESTful APIs, and advanced database architectures.";
        skillsText = "modern web architectures, scalable cloud deployments, and advanced frontend-to-backend data flows.";
    } else if (currentTrack === "APP") {
        labName = "Mobile Ecosystems Lab";
        roleText = "Mobile Application Engineer Intern";
        certBodyText = "Awarded for demonstrating exceptional proficiency in Mobile Application Engineering. The candidate has successfully engineered high-performance, cross-platform mobile solutions, mastering complex state management, native API integrations, and intuitive UI/UX paradigms.";
        skillsText = "cross-platform mobile architecture, native module integrations, and high-performance UI rendering loops.";
    } else {
        labName = "AI & Machine Learning Lab";
        roleText = "AI/ML Research Engineer Intern";
        certBodyText = "Awarded for demonstrating exceptional proficiency in Artificial Intelligence and Data Science. The candidate has successfully designed, trained, and optimized advanced machine learning models, deploying predictive analytics and robust neural network architectures.";
        skillsText = "deep learning methodologies, predictive data modeling, and the deployment of advanced neural networks.";
    }

    document.querySelectorAll(".logo-sub").forEach(el => el.innerText = labName);
    const certBody = document.querySelector(".cert-body-text");
    if(certBody) certBody.innerHTML = certBodyText;
    
    // Fill Offer Letter (With Advanced Corporate Verbiage)
    const offerContent = document.querySelector("#offer-element .offer-body");
    if(offerContent) {
        offerContent.innerHTML = `
            <p><strong>To, <span id="offer-name">${data.name || 'Student'}</span></strong></p>
            <p><strong>Subject: Advanced Internship Offer Letter</strong></p>
            <p>Dear Candidate,</p>
            <p>We are exceedingly pleased to formally offer you an educational internship position at UniBolt's <strong>${labName}</strong>.</p>
            <div style="background: #f4f4f5; padding: 20px; border-left: 4px solid #8b5cf6; margin: 20px 0; color: #333; font-size: 16px;">
                <strong>Position:</strong> ${roleText}<br>
                <strong>Duration:</strong> ${strStart} - ${strEnd} (1 Month Intensive)<br>
                <strong>Mode:</strong> Remote (Asynchronous Collaboration)
            </div>
            <p>During your tenure, you will spearhead high-impact initiatives involving ${skillsText} We are confident that your technical acumen will drive significant innovation within our laboratory environment.</p>
        `;
    }

    // 4. Update QR Code & UB ID Formatter
    const ubID = "UB-" + uid.substring(0,8).toUpperCase();
    const qrImg = document.querySelector(".footer-left img");
    const fallbackQrDiv = document.getElementById("qrcode");
    
    // Hide local HTML QR div so API QR displays perfectly without overlapping
    if (fallbackQrDiv) fallbackQrDiv.style.display = "none";
    if(qrImg) {
        // NEW LINE:
qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://unibolt.in/verify.html?uid=${ubID}`;
        qrImg.style.display = "block";
    }
    
    const certIdEl = document.getElementById("cert-id");
    if(certIdEl) certIdEl.innerText = "ID: " + ubID;


    // 5. Unlock Logic
    const xp = data.xp || 0;
    const streak = data.streak || 0;
    
    if (xp >= 1000 && streak >= 20) {
        const lock = document.getElementById("cert-lock");
        if(lock) lock.style.display = "none";
        
        const btn = document.getElementById("dl-cert-btn");
        if(btn) {
            btn.disabled = false;
            btn.className = "btn btn-primary";
            btn.style.background = "#d4af37";
            btn.style.color = "#000";
            btn.innerHTML = `<i class="fa-solid fa-download"></i> Download Certificate`;
            btn.onclick = downloadCertificate;
        }
    } else {
        const msg = document.getElementById("lock-msg");
        if(msg) msg.innerHTML = `${xp}/1000 XP | ${streak}/20 Days`;
    }
}

// --- UNIVERSAL DOWNLOADER (Preserved) ---
window.downloadOffer = function() {
    downloadPDF('offer-element', `UniBolt_${currentTrack}_Offer.pdf`, 'portrait');
};

window.downloadCertificate = function() {
    downloadPDF('cert-element', `UniBolt_${currentTrack}_Certificate.pdf`, 'landscape');
};

function downloadPDF(elementId, filename, orientation) {
    const original = document.getElementById(elementId);
    
    const clone = original.cloneNode(true);
    clone.style.transform = "none"; 
    clone.style.position = "relative";
    clone.style.margin = "0";
    clone.style.boxShadow = "none";
    clone.style.zIndex = "99999"; 
    
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.top = '0';
    container.style.left = '0';
    container.style.zIndex = '-1000';
    container.style.background = '#fff';
    container.style.overflow = 'hidden'; 
    
    if(orientation === 'landscape') {
        container.style.width = '1122px';
        container.style.height = '793px';
    } else {
        container.style.width = '793px';
        container.style.height = '1122px';
    }

    container.appendChild(clone);
    document.body.appendChild(container);

    const opt = {
        margin:       0,
        filename:     filename,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { 
            scale: 2, 
            useCORS: true, 
            scrollY: 0,
            logging: true,
            windowWidth: orientation === 'landscape' ? 1123 : 794 
        },
        jsPDF: { 
            unit: 'px', 
            format: [orientation === 'landscape' ? 1123 : 794, orientation === 'landscape' ? 794 : 1123], 
            orientation: orientation 
        }
    };

    setTimeout(() => {
        html2pdf().set(opt).from(clone).save().then(() => {
            document.body.removeChild(container);
        }).catch(err => {
            console.error("PDF Error:", err);
            alert("Download failed. Please try on Desktop.");
            document.body.removeChild(container);
        });
    }, 500);
}