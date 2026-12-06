# Frontend Web App (`frontend/user-web`)

`frontend/user-web` is a Progressive Web App built with **Vite**, **TypeScript**, **React**, **Tailwind CSS**, **react-router-dom**, and **vite-plugin-pwa**.

---

## Routes (`react-router-dom`)

| Path | View | Responsibility |
| :--- | :--- | :--- |
| `/` | `WelcomePage` | Starter prompt cards and initial composer that creates a new SQLite session and redirects to `/chat/:sessionId`. |
| `/chat/:sessionId` | `ChatPage` | Loads persisted message history from `domain-service`, appends optimistic turns, shows pending/error states, and sends multi-turn prompts. |
| `/status` | `StatusPage` | Queries `GET /api/health` to verify SQLite `robot_db.db` connectivity and `robot-reply-service` (`:8081`) adapter status. |
| `*` | Redirect | Redirects unknown routes cleanly to `/`. |

---

## Progressive Web App (PWA) Features

- **Web App Manifest** (`vite-plugin-pwa`):
  - Configured with `display: 'standalone'`, `id: '/'`, `start_url: '/'`, `short_name: 'PolyU Robot'`, and separate `any` (`192x192`, `512x512`) and `maskable` (`512x512`) PNG icons plus `apple-touch-icon.png` (`180x180`).
- **Service Worker & Caching**:
  - Precaches application shell assets (`js`, `css`, `html`, `png`, `svg`) and caches Google Fonts (`Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono`) via Workbox `CacheFirst`.
  - Enabled in development (`devOptions.enabled: true`) for immediate installability testing.
- **In-App Install Prompt (`PWAInstallButton`)**:
  - Listens for `beforeinstallprompt` on Chromium/desktop/Android and renders an install button in the workspace top bar.
  - Detects iOS Safari and opens a guided **Add to Home Screen** modal.
  - Automatically hides when already running in `standalone` mode.
- **Connectivity Banner (`OfflineIndicator`)**:
  - Monitors `online` / `offline` browser events and notifies users when offline mode is active.
