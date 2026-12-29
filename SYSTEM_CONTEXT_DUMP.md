# SYSTEM_CONTEXT_DUMP

## 1. EXHAUSTIVE DIRECTORY MAP

```text
e:\UniBolt X\UNIBOLT\
├───.env.example                 # Example environment variables template for the backend.
├───.gitignore                   # Standard git ignore file.
├───404.html                     # Custom 404 error page.
├───about.html                   # About page detailing the company/product.
├───admin/                       # Admin-specific assets or sub-pages.
├───admin*.html                  # Various admin dashboard pages (analytics, content, users, etc.).
├───admin-style.css              # Styling specific to the admin dashboard.
├───ai*.html                     # Pages related to the AI track/features.
├───api/
│   └───send-email.js            # Serverless function version of the email dispatcher (likely for Vercel).
├───app*.html                    # Pages related to the App Development track/features.
├───auth-guard.js                # Core script enforcing authentication checks on protected pages.
├───Backend/
│   ├───package.json             # Node.js backend dependencies (express, nodemailer, cors).
│   └───server.js                # Express server handling Zoho SMTP email dispatching.
├───contact.html                 # Contact us page.
├───css/
│   └───admin-style.css          # Additional admin styling.
├───dashboard.css                # Primary styling for user dashboards (includes Bento grid).
├───dashboard.html               # Main user dashboard interface.
├───firebase-config.js           # Core Firebase initialization and API keys.
├───firebase.json                # Firebase hosting configuration.
├───home.css                     # Landing page styling.
├───index.html                   # Main landing page.
├───js/                          # Core frontend JavaScript modules.
│   ├───admin-*.js               # Logic for admin interfaces.
│   ├───firebase-config.js       # Another copy or specific configuration for Firebase.
│   ├───dashboard.js             # Client-side logic for the dashboard.
│   └───*-backend.js             # Logic bridging UI interactions with Firestore.
├───login.html                   # User authentication page.
├───package.json                 # Project root package configuration.
├───rules                        # Firestore security rules definitions.
├───server.js                    # Root-level Express server (similar/identical to Backend/server.js).
├───style.css                    # Global application styles.
└───vercel.json                  # Vercel deployment configuration.
```

## 2. ARCHITECTURE & STATE MANAGEMENT

**Application Structure:**
The project is a Vanilla JavaScript Single-Page Application (SPA) natively integrated with a Serverless/BaaS architecture. It relies heavily on **Firebase** (Firestore, Auth, Hosting) for its primary operations, while utilizing a lightweight **Node.js/Express backend** exclusively for dispatching emails via Zoho SMTP.

**User Request Lifecycle:**
1. **UI Interaction:** A user interacts with an element on a page (e.g., `dashboard.html`).
2. **Client-Side Logic:** Vanilla JS event listeners (e.g., in `js/dashboard.js`) capture the interaction.
3. **BaaS Communication:** The JS module directly queries or mutates data in Firebase Firestore using the client-side SDK.
4. **Backend (Exception):** If the action is sending an email, the JS module makes an HTTP POST request to the Node.js backend (`/api/send-email`), which then uses Nodemailer to send the email and returns a success/failure response.
5. **UI Update:** The UI is manually updated via DOM manipulation based on the Firestore or Backend response. Real-time updates are handled via Firestore `onSnapshot` listeners.

**State Management:**
State is loosely managed across files using DOM attributes, URL parameters, and direct reads from Firestore. There is no centralized state manager (like Redux or Vuex). Authentication state is managed natively by the Firebase Auth SDK (`onAuthStateChanged`).

## 3. DATABASE & BACKEND CONNECTIONS (CRITICAL)

**Database Schema (Firestore):**
- `users`: Stores user profiles, progress, and roles.
- `tasks`: Course content and assignments.
- `platform_settings`: Global application configurations.
- `leaderboard`: User XP and ranking data.
- `certificates` / `cert_verifications`: Issued certificates and their validation logs.
- `tickets`: User support requests.
- Additional collections: `gallery`, `app_submissions`, `research`, `notifications`, `admin_logs`, `access_violations`.

**Backend Connection:**
The primary backend is **Firebase Firestore**, connected directly from the client. The secondary backend is a Node.js Express server running locally on port 5000 (or deployed), which handles email sending.

**Firebase Initialization (Raw Code):**
```javascript
// js/firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCLaf8yGis2vT0DA4HlGlXXBKgFoCNGfDY",
    authDomain: "unibolt-f7005.firebaseapp.com",
    projectId: "unibolt-f7005",
    storageBucket: "unibolt-f7005.firebasestorage.app",
    messagingSenderId: "121987854250",
    appId: "1:121987854250:web:21a9f50aad54b2143a85d3",
    measurementId: "G-21W55ET9E6"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };
```

**Database Rules (Raw Code):**
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && (
        request.auth.token.email == 'admin@unibolt.in' ||
        request.auth.token.email == 'harshit@gmail.com'
      );
    }
    function isAuthenticated() {
      return request.auth != null;
    }
    match /users/{userId} {
      allow read: if isAuthenticated() && (request.auth.uid == userId || isAdmin());
      allow write: if isAuthenticated() && (request.auth.uid == userId || isAdmin());
    }
    // ... other rules ...
  }
}
```

## 4. UI/UX & DESIGN SYSTEM DEEP-DIVE

**CSS Architecture:**
The project uses standard Vanilla CSS without a preprocessor (no SCSS/SASS) or utility framework (like Tailwind). Styles are scoped per page or component (e.g., `dashboard.css`, `admin-style.css`, `home.css`).

**Design Patterns:**
- **iPhone Bento Layouts:** The dashboard heavily utilizes Bento grid structures, implemented natively with CSS Grid.
- **Glassmorphism:** Widespread use of `backdrop-filter: blur(10px)` and semi-transparent `rgba` backgrounds over gradient or animated backdrops.
- **Interactions:** Interactive elements are handled via CSS `:hover` states with transitions, and JavaScript is used to toggle active classes for modals, menus, and toasts.

**Primary Layout Wrapper (Raw Code):**
```html
<div class="app-container">
    <!-- Sidebar / Navigation -->
    <header>...</header>
    
    <div class="page-body">
        <h1 style="margin-bottom: 10px;">Welcome, <span id="dash-name">Student</span>! 👋</h1>
        
        <!-- Bento Grid Implementation -->
        <div class="bento-grid">
            <div class="card card-large" style="background: linear-gradient(135deg, #4c1d95, #7c3aed) !important; border: none; align-items: flex-start;">
                <!-- Content -->
            </div>
            <!-- More Cards -->
        </div>
    </div>
</div>
```

```css
/* Bento Grid CSS */
.bento-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    grid-template-rows: repeat(2, 200px);
    gap: 20px;
    margin-top: 25px;
}
@media (max-width: 1024px) {
    .bento-grid { grid-template-columns: 1fr 1fr; grid-template-rows: auto; }
}
.card-large { grid-column: span 2; }
.card-tall { grid-row: span 2; }
```

## 5. OFFENSIVE SECURITY & VULNERABILITY SCAN

**Authentication & Authorization:**
Handled entirely by Firebase Authentication. Session tokens are managed securely by the Firebase SDK (typically stored in IndexedDB or LocalStorage under the hood). Authorization is enforced primarily via Firestore Security Rules.

**Security Risks & Vulnerabilities:**
1. **Hardcoded Admin Credentials:** The `firestore.rules` file hardcodes admin email addresses (`admin@unibolt.in`, `harshit@gmail.com`). This is a critical maintainability and security risk. If an admin leaves or an email is compromised, a code deployment is required to revoke access.
2. **CORS Misconfiguration:** The Express backend (`server.js`) uses `app.use(cors());` without explicitly defining allowed origins. This allows any origin to make POST requests to the `/api/send-email` endpoint, potentially leading to abuse or spam if the endpoint lacks strict rate limiting or authentication checks.
3. **Exposed API Keys:** The Firebase configuration (including `apiKey`) is exposed in `firebase-config.js`. While this is standard practice for Firebase web apps, it emphasizes the absolute reliance on correctly configured Firestore rules to prevent unauthorized database manipulation.
4. **Client-Side Bulk Email Trust:** The backend email endpoint trusts the `studentsList` array sent from the client: `const students = req.body.studentsList;`. A malicious user could intercept and modify this payload to send arbitrary emails or spam via the Zoho account.

**Environment Variables:**
Secrets for the backend (Zoho SMTP credentials) are managed via a `.env` file (`ZOHO_USER`, `ZOHO_PASSWORD`) and loaded using the `dotenv` package.
