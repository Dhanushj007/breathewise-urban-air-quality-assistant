# BreatheWise – Urban Air Quality Assistant

**Breathe Better. Live Smarter. Build a Cleaner Tomorrow.**

BreatheWise helps families and communities make practical choices during winter smog and everyday urban air pollution. It combines location-specific Open-Meteo/CAMS model estimates with schedule-aware routines, indoor air guidance, family precautions, lower-emission alternatives, and an optional Gemini assistant.

## Features

- Search by city or explicitly opt in to browser geolocation.
- Show US AQI, PM2.5, PM10, NO2, O3, SO2, and CO when supplied by the source. Missing values stay unavailable; the app does not invent readings.
- Explore hourly model estimates in a responsive SVG chart with an accessible data table. The current API window includes up to 24 past hours and 6 forecast hours; it is not station-verified history.
- Build a rule-based morning, afternoon, and evening plan using AQI, schedule, activity, transport, and household preferences. Ask the AI assistant to adapt it in conversation.
- Get room-specific indoor air suggestions and general guidance for children, older adults, outdoor workers, and people with respiratory sensitivities. BreatheWise does not diagnose or prescribe medication.
- Track sustainable actions on this device and explain qualitative environmental benefits without claiming unsupported numerical savings.
- Use Gemini through the backend. A missing key is reported clearly. Optional rule-based mock responses are labeled and only enabled when `ENABLE_MOCK_AI=true` in development.

## Architecture

```text
frontend/  React, Vite, strict TypeScript, Tailwind CSS, Lucide, native SVG charts
backend/   FastAPI, Pydantic, Open-Meteo client, Gemini Interactions API
```

The browser calls FastAPI; Gemini credentials remain in the backend environment. The backend validates request schemas and sizes, restricts CORS to configured origins, applies API security headers, and rate-limits requests. Redis provides shared caching and atomic distributed rate limits in production. Local development can run with bounded in-process caches and limits.

Authentication is not used: air-quality and routine guidance are public, no user account is created, and chat history is held only in the active browser session. Rate limits protect public endpoints from excessive use.

## Requirements

- Node.js 20.19+ or 22.12+
- Python 3.11+
- npm

## Local setup

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

On macOS or Linux, activate with `source .venv/bin/activate` and copy `.env.example` to `.env`.

Set `GEMINI_API_KEY` in `backend/.env` for real Gemini responses. Create and manage keys in [Google AI Studio](https://aistudio.google.com/app/apikey). Never put the key in frontend variables or commit `.env`. For a clearly labeled local mock, leave the key empty and set `ENABLE_MOCK_AI=true`.

Open-Meteo air-quality and geocoding requests do not require a key for this project. Live data is returned only when the upstream service supplies it; the API reports safe errors when it is unavailable.

### Frontend

In a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Vite proxies `/api` to `http://127.0.0.1:8000`. Set `VITE_API_BASE_URL` to the backend origin only when the backend is hosted elsewhere. Browser geolocation is requested only after the user chooses **My location**.

## Configuration

See [`backend/.env.example`](backend/.env.example).

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Server-only Gemini key; blank disables live AI |
| `GEMINI_MODEL` | Gemini model identifier |
| `ENABLE_MOCK_AI` | Explicit development-only mock switch; production rejects it |
| `ALLOWED_ORIGINS` | Comma-separated exact browser origins allowed by CORS |
| `REDIS_URL` | Shared Redis/Key Value connection for production cache and limits |
| `RATE_LIMIT_HMAC_KEY` | Secret of at least 32 characters used to hash rate-limit identities |
| `RATE_LIMIT_PER_MINUTE` | Per-client general API limit |
| `AI_RATE_LIMIT_PER_MINUTE` | Per-client Gemini request limit |
| `MAX_REQUEST_BODY_BYTES` | Maximum API request body size |
| `VITE_API_BASE_URL` | Optional backend origin embedded at frontend build time |

Production startup requires Redis, a strong `RATE_LIMIT_HMAC_KEY`, exact non-local CORS origins, and mock AI disabled. Air-quality cache entries expire after five minutes; city geocoding entries expire after one hour. The Render blueprint provisions a private Key Value service.

## Checks and tests

Frontend checks:

```powershell
cd frontend
npm run lint
npm run format:check
npm run typecheck
npm run test:coverage
npx playwright install chromium
npm run test:e2e
npm run build
npm run audit:lighthouse
npm audit --audit-level=high
```

Backend checks:

```powershell
cd backend
python -m ruff check app
python -m ruff format --check app
python -m pytest --cov=app --cov-report=term-missing
pip-audit -r requirements-dev.txt
```

The frontend Vitest suite covers AQI boundaries, API errors, chart alternatives, location requests, and routine personalization. Playwright exercises city search, charts, routines, assistant context, indoor and family guidance, sustainable actions, mobile navigation, geolocation, and API failures; axe checks every dashboard section against WCAG 2.2 AA tags. A Lighthouse accessibility audit runs on the production build and enforces a 95/100 threshold. Coverage thresholds are 70% lines, 66% statements, 55% branches, and 50% functions on the frontend; backend coverage must remain at or above 85%.

CI runs these checks, dependency scans, the production build, and browser audits for pull requests and pushes. Gemini tests use a mocked provider unless a separately configured live check is deliberately run; a passing mock test does not prove live Gemini availability.

## Deployment preparation

- **Frontend:** Configure Vercel with the project root set to `frontend`. `frontend/vercel.json` includes an SPA fallback and browser security headers. Set `VITE_API_BASE_URL` to the HTTPS backend origin at build time.
- **Backend:** Use the root [`render.yaml`](render.yaml) blueprint and [`backend/Dockerfile`](backend/Dockerfile). Set `GEMINI_API_KEY`, `RATE_LIMIT_HMAC_KEY`, and `ALLOWED_ORIGINS` in the hosting dashboard. The blueprint provisions private Redis and injects its connection string.
- **Health check:** `GET /api/health`.

These files prepare deployment; no service has been deployed from this repository.

## Privacy and safety

Geolocation is opt-in. Coordinates are sent to Open-Meteo for a local estimate and may be cached by the backend; they are not attached to an account. Routine preferences and tracked actions are stored in browser `localStorage`. BreatheWise does not persist chat history. When Gemini is configured, the current question, relevant local air-quality context, preferences, and a short conversation history are sent to Google with provider interaction storage disabled; Google's own processing terms still apply.

Access logs redact client IPs and query strings. The application does not log message bodies or provider exceptions. Health guidance is general information: follow local authority alerts and consult a qualified health professional for personal medical concerns.

## License

Prepared for PromptWars Challenge 6. Add the license required by your submission or deployment before public release.
