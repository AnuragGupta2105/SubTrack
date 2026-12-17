# SubTrack

Take control of your subscriptions.

## Local setup

Use Node 24 and npm. Run these commands in client with the existing Express backend listening on port 5000.

```sh
npm install
npm run dev
```

The default API base is http://localhost:5000/api. For a different backend set VITE_API_URL in client/.env.local to its full public API base including /api. Restart Vite after changes. Never put a signing key, database URL or other credential in a VITE_ variable. Browser builds publish these values.

Run npm run build for the production bundle and npm run preview to serve dist locally. Generate and review the npm lockfile on a clean network-connected install before pinning deployment dependencies.

## How it works

- src/App.jsx defines public and protected React Router routes. The dashboard bundle loads separately so signing in does not require Recharts.
- contexts/AuthContext.jsx and hooks/useAuth.js manage the current user. Account handles both login and registration. Only the required fields go to the API. Confirmation stays in the form. Profile displays the verified account and offers sign-out.
- api/http.js attaches the bearer token to private requests. A matching 401 ends the session. The app verifies stored sessions through GET /auth/me on reload. A network failure allows retry.
- api/subscriptions.js wraps list, create, update, delete, stats and upcoming calls. hooks/useSubscriptions.js cancels stale reads and debounces searches. Layout owns the shared editor and refreshes mounted queries after changes and when the UTC day changes. Navigating back to the dashboard fetches fresh data.
- components/Editor.jsx uses a native modal dialog. It submits only editable fields. Yearly maps to annual. Rows.jsx renders subscriptions and renewals, including urgency badges. The API accepts one category per query.
- Dashboard displays active equivalents from /subscriptions/stats, recent rows sorted by creation, and the next 30 days from /subscriptions/upcoming. Charts uses category monthly totals and the six highest active monthly equivalents. No client-side sample data is used.
- Renewals uses server ordering and daysUntilRenewal. utils/format.js renders dates in UTC and currency in INR. src/index.css combines Tailwind v4 with shared component styles, mobile bottom navigation and compact table layouts.

## Session trade-offs

The JWT lives in sessionStorage for this tab and survives reloads. Passwords are never persisted by the application. Same-origin JavaScript can read sessionStorage, so XSS could expose a token. Use HTTPS, restrict third-party scripts and configure an appropriate content security policy. An HttpOnly cookie would require coordinated server and CSRF changes. Signing out removes the local token. The backend does not revoke already issued JWTs.

## Tests

Install server dependencies first. Tests import the Express application without launching its normal startup path. They use a disposable MongoDB process on loopback, a temporary data directory, generated credentials and a random signing key. Set MONGOD_BINARY if mongod is outside the server test helper's default location.

- npm test runs the Axios contract and session checks against the isolated API.
- npm run test:browser runs the headless Chrome workflow including route protection, forms, CRUD, filters, chart presence, renewal badges, profile, logout and expiry. Set CHROME_BIN to your Chrome executable outside the default Windows installation. The test uses a temporary browser profile and checks page width at 375, 768 and 1440 pixels.

## Vercel

Choose client as the project root and Vite as the framework. Use npm run build and dist. Set VITE_API_URL to the deployed HTTPS API base ending in /api for each environment and rebuild. Configure the backend to allow the frontend origin and Authorization header. vercel.json routes deep links to index.html. Deploy the backend separately.
