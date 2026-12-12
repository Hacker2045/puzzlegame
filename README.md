# Real Photo Block Puzzle

The game UI is built with React JSX and Vite. Express exposes a MongoDB-backed progress API; local progress remains available if MongoDB is not configured.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` to a running MongoDB instance.
3. Start the frontend and API together with `npm run dev`.
4. Open http://127.0.0.1:5173.

## Open on a phone

Connect the phone and development computer to the same Wi-Fi network. Find the computer's Wi-Fi IPv4 address (for example, with `ipconfig`), then open `http://<computer-ip>:5173` on the phone. Vite hot reload refreshes the page when source files change. If the page cannot connect, check that the local network and firewall allow access to port 5173.

Without MongoDB, the game still runs and saves progress in this browser's local storage; cloud sync is unavailable.

## Production build

Run `npm run build`, then start the Express server with `npm start`. The server serves the built app when `NODE_ENV=production`.

## Android build (Capacitor)

Run `npm run build`, `npx cap add android` (first time), `npx cap sync`, and `npx cap open android`. In Android Studio, use **Build > Generate Signed Bundle (AAB)**.

Before publishing: replace sample photo URLs/licences, support email, privacy policy text, and wire Google Play Billing into "Remove Ads".
