# Smart Sprayer - Plant Disease Detection

A mobile-friendly web app for detecting plant diseases using ML and triggering automated pesticide spraying via ESP32.

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Backend (Choose One Option)

**Option A: Use Mock Server (For Testing)**
```bash
# Terminal 1: Start mock backend
npm run mock-server

# Terminal 2: Start frontend
npm run dev
```

**Option B: Use Real Backend**
```bash
# Create .env file
cp .env.example .env

# Edit .env and set your backend URL
# VITE_BACKEND_URL=https://your-backend.onrender.com

npm run dev
```

### 3. Open in Browser
Navigate to `http://localhost:5173` (or the URL shown in terminal)

## Features

- 📸 Capture or upload plant images
- 🤖 ML-based disease detection
- 🚿 Automated ESP32 spray trigger
- 📡 Backend connectivity status
- 📱 Mobile-optimized UI

## Troubleshooting

If you see "Failed to fetch" errors, see [SETUP.md](./SETUP.md) for detailed solutions.

---

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
