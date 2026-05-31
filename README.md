# AstraCX — Voice-First Customer Experience Platform

> Deploy an intelligent AI voice assistant that handles support queries, integrates with your tools, and surfaces real-time CX insights — powered by Gemini 2.0 Flash and MCP.

[![Built with Gemini](https://img.shields.io/badge/Built%20with-Gemini%202.0%20Flash-4285F4?style=flat&logo=google)](https://ai.google.dev)
[![Firebase](https://img.shields.io/badge/Hosted%20on-Firebase-FFCA28?style=flat&logo=firebase)](https://firebase.google.com)
[![MCP](https://img.shields.io/badge/Tools-MCP%20Protocol-000?style=flat)](https://modelcontextprotocol.io)

---

## 🏗️ Monorepo Structure

```
astracx/
├── apps/
│   ├── web/           # Next.js 14 frontend (Firebase Hosting)
│   └── orchestrator/  # Express backend (Cloud Run)
├── packages/
│   └── shared/        # TypeScript types
├── scripts/
│   └── seed-firestore.mjs  # Demo data seeder
├── firestore.rules
├── firestore.indexes.json
└── firebase.json
```

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone <repo-url> astracx
cd astracx
npm install
```

### 2. Firebase Setup

```bash
# Create a Firebase project at console.firebase.google.com
# Enable: Authentication, Firestore, Hosting

npx -y firebase-tools@latest login
npx -y firebase-tools@latest use --add
```

### 3. Configure Environment Variables

```bash
# Web app
cp apps/web/.env.example apps/web/.env.local
# Fill in your Firebase client config values

# Orchestrator
cp apps/orchestrator/.env.example apps/orchestrator/.env
# Fill in GEMINI_API_KEY and FIREBASE_SERVICE_ACCOUNT_JSON
```

Get your Gemini API key at: https://aistudio.google.com/app/apikey

### 4. Seed Firestore Demo Data

```bash
# Place your service-account.json in the project root
node scripts/seed-firestore.mjs
```

### 5. Run Locally

```bash
# Terminal 1: Backend
cd apps/orchestrator && npm run dev

# Terminal 2: Frontend
cd apps/web && npm run dev
```

- Frontend: http://localhost:3000
- Backend: http://localhost:8080
- Demo: http://localhost:3000/demo
- Dashboard: http://localhost:3000/dashboard

---

## 🎙️ Voice Flow

```
User speaks → Web Speech API (STT)
           → POST /session/message
           → Gemini 2.0 Flash (function calling)
           → MCP Tools executed if needed
           → Natural language response
           → Web Speech Synthesis (TTS)
           → Response spoken aloud
           → Stored in Firestore
```

---

## 🔧 MCP Tools

| Tool | Description |
|---|---|
| `search_faq` | Keyword search against business FAQ docs |
| `create_ticket` | Creates support ticket in Firestore |
| `check_order_status` | Looks up order by ID |
| `escalate_to_human` | Flags session, notifies admin dashboard |
| `capture_feedback` | Stores CSAT rating |
| `get_business_info` | Returns hours, location, policies |

---

## ☁️ Deployment

### Backend — Cloud Run

```bash
cd apps/orchestrator
gcloud run deploy astracx-orchestrator \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=xxx,FIREBASE_PROJECT_ID=yyy
```

### Frontend — Firebase Hosting

```bash
cd apps/web
npm run build

# Update firebase.json public path if using Next.js export
npx -y firebase-tools@latest deploy --only hosting
```

### Firestore Rules + Indexes

```bash
npx -y firebase-tools@latest deploy --only firestore
```

---

## 📊 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router) |
| Voice | Web Speech API (STT + TTS) |
| AI | Gemini 2.0 Flash |
| Tools | MCP (Model Context Protocol) |
| Auth | Firebase Authentication |
| Database | Cloud Firestore |
| Backend | Cloud Run (Express + TypeScript) |
| Hosting | Firebase Hosting |
| UI Gen | Google Stitch |

---

## 📝 License

MIT — Built for the BWAIPL hackathon.
