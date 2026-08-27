# CivicMind (Remix CivicResolve)

> **Intelligent Campus Complaint-to-Resolution Platform Powered by Google Gemini AI & Firebase**

CivicMind is a full-stack, enterprise-grade campus grievance management system designed to streamline complaint logging, AI-assisted categorization, SLA tracking, and administrative resolution workflows for university students, faculty, and administrative departments.

---

## 🌟 Key Features

### 🎓 Student Portal
- **AI-Powered Grievance Filing**: Submit complaints with automated severity detection, department tagging, and keyword extraction powered by Google Gemini 2.5.
- **Smart Image Analysis**: Attach camera snapshots or images of campus issues with AI vision inspection.
- **Live SLA & Ticket Tracking**: Track ticket progress from submission, triage, in-progress investigation to final resolution with timeline milestones.
- **Complaint History & Archive**: Search, filter, and inspect past grievances, departmental responses, and status history.
- **Student Profile Management**: Manage student credentials, department, roll number, and contact preferences.

### 🛡️ Administrative & Department Console
- **Centralized Triage Dashboard**: Review pending tickets across all campus blocks and facilities with real-time stats and priority badges.
- **Department Routing**: Direct routing to specific university wings (Hostels, Electrical, Civil/Infrastructure, Library, IT/Laboratories, Transport, Academic affairs).
- **Resolution & Escalation Workflows**: Update ticket states (`Pending` ➔ `In Progress` ➔ `Resolved` ➔ `Rejected`), add official resolution remarks, and monitor SLA breach alerts.

### 🏛️ University Campus Architecture & Visual Identity
- **Contextual Campus Visuals**: Features high-resolution photography of iconic campus landmarks:
  - **Bhuvana Bhavan (A Block)**: Executive & Administrative Quad
  - **Aryabhatta Bhavan (H Block)**: Engineering & Academic Complex
  - **Sri Visweswarayya Bhavan (U Block)**: Student Pavilion & Classic Dome
  - **NTR Vignan Central Library**: University Knowledge & Resource Center
- **Adaptive Day & Night Theme**: Full light/dark mode support with calibrated contrast overlays.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS v4, Motion (`motion/react`), Lucide Icons |
| **Backend** | Node.js, Express, TypeScript (`tsx`), JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| **Artificial Intelligence** | Google GenAI SDK (`@google/genai`), Gemini 2.5 Flash |
| **Database & Persistence** | Firebase Firestore & Local Persistent Store |
| **Build & Bundling** | Vite 6, esbuild |

---

## 📁 Project Structure

```text
├── public/
│   └── images/              # Campus landmark photographic assets
├── server/
│   ├── db.ts                # Database synchronization & data stores
│   └── gemini.ts            # Server-side Gemini AI integration & prompts
├── src/
│   ├── assets/              # Static vector and image assets
│   ├── components/          # Reusable UI components (Navbar, Backgrounds, etc.)
│   ├── context/             # AuthContext, ThemeContext
│   ├── pages/               # Application views
│   │   ├── LaunchPage.tsx          # Welcome gateway
│   │   ├── LoginPage.tsx           # Authentication
│   │   ├── RegisterPage.tsx        # Account creation
│   │   ├── StudentDashboard.tsx    # Student portal overview
│   │   ├── SubmitComplaintPage.tsx # AI-assisted complaint filing
│   │   ├── TrackComplaintPage.tsx  # Real-time SLA ticket tracking
│   │   ├── MyComplaintsPage.tsx    # Archive and history
│   │   ├── ProfilePage.tsx         # User profile
│   │   └── AdminDashboard.tsx      # Administrative governance console
│   ├── types.ts             # Shared TypeScript models & interfaces
│   ├── App.tsx              # Root application router & layout
│   ├── main.tsx             # React entry point
│   └── index.css            # Tailwind CSS styling
├── .env.example             # Template for required environment variables
├── firebase-blueprint.json  # Firestore security & schema blueprint
├── firestore.rules          # Firestore security rules
├── metadata.json            # Application metadata and runtime permissions
├── package.json             # Project dependencies and lifecycle scripts
├── server.ts                # Full-stack Express server entry point
├── tsconfig.json            # TypeScript configuration
└── vite.config.ts           # Vite build configuration
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm** or **bun** / **pnpm** / **yarn**
- A **Google Gemini API Key** (from [Google AI Studio](https://aistudio.google.com/))

---

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/<your-username>/civicmind.git
   cd civicmind
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and supply your keys:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   APP_URL=http://localhost:3000
   ```

---

### 💻 Development

Run the full-stack development server:

```bash
npm run dev
```

The application will start at `http://localhost:3000`.

---

### 📦 Production Build

To compile both client and backend bundles for production deployment:

```bash
npm run build
```

To run the built production server:

```bash
npm start
```

---

## 🔐 Environment Variables

| Variable | Description | Required |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Google Gemini API key used for grievance analysis and categorization | **Yes** |
| `APP_URL` | Base URL of the hosted application (defaults to `http://localhost:3000` in dev) | **Optional** |

---

## 🛡️ Security & Privacy
- All calls to the Gemini API are executed strictly on the **server-side** (`/api/*`), ensuring API keys and credentials are never exposed to the client browser.
- Passwords are securely hashed using `bcryptjs` with salted rounds.
- Role-based authorization ensures students only access authorized actions while administrative routes require verified credentials.

---

## 📄 License
This project is open source and available under the [MIT License](LICENSE).
