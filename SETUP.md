# Smart Sprayer Setup Guide

## Problem: "Failed to fetch" Error

This error occurs when the frontend cannot connect to the backend API server.

## Solutions

### Option 1: Use Deployed Backend (Recommended for Testing)

If you have a backend deployed on Render or another platform:

1. Create a `.env` file in the project root:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and set your backend URL:
   ```
   VITE_BACKEND_URL=https://your-backend.onrender.com
   ```

3. Restart the Vite dev server:
   ```bash
   npm run dev
   ```

### Option 2: Run Backend Locally

If you have a local backend server:

1. Start your backend server on port 8080 (or another port)

2. If using a different port, create/edit `.env`:
   ```
   VITE_BACKEND_URL=http://127.0.0.1:YOUR_PORT
   ```

3. Make sure your backend has these endpoints:
   - `POST /predict` - for ML model predictions
   - `POST /trigger-esp` - for ESP trigger proxy
   - `GET /health` - for health checks (optional but recommended)

4. Restart the Vite dev server

### Option 3: Create a Mock Backend (For Frontend Development)

If you don't have a backend yet, you can create a simple mock server:

1. Install json-server:
   ```bash
   npm install -D json-server
   ```

2. Create `mock-server.js` in the project root (see below)

3. Run it:
   ```bash
   node mock-server.js
   ```

## Backend Status Indicator

The app now shows a backend status banner at the top:
- **Green**: Backend is online and reachable
- **Red**: Backend is offline or unreachable
- **Yellow**: Not checked yet

Click the "Check" button to test connectivity.

## Required Backend Endpoints

Your backend should implement:

1. **POST /predict**
   - Accepts: multipart/form-data with `file` field
   - Returns: `{ prediction: "healthy" | "diseased", ... }`

2. **POST /trigger-esp**
   - Accepts: `{ esp_url: string, action: string, duration_ms: number }`
   - Returns: `{ success: boolean, message: string }`

3. **GET /health** (optional)
   - Returns: `{ status: "ok" }`
