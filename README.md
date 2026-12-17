# SubTrack

**Take control of your subscriptions.**

Anurag Gupta · Frigga Cloud Labs · Software Developer Internship assessment

SubTrack is a MERN application for tracking recurring expenses in Indian rupees. It brings monthly and yearly plans into one view, shows which categories account for the most spending and lists the next renewals.

## Live Deployment

SubTrack is deployed and operational as a full-stack MERN application.

- **Live Application:** https://sub-track-fawn.vercel.app
- **Backend API:** https://subtrack-qx8m.onrender.com/api
- **Health Check:** https://subtrack-qx8m.onrender.com/api/health
- **GitHub Repository:** https://github.com/AnuragGupta2105/SubTrack

The initial production deployment passed all eight manual functional checks. All nine automated backend test results passed after upgrading Mongoose. The backend production dependency audit reported zero vulnerabilities.

Final regression verification of the upgraded production deployment remains pending.

## The problem

A yearly invoice and a monthly debit are hard to compare at a glance. A ₹1,200 annual plan adds ₹100 to a monthly budget. SubTrack displays the original charge alongside comparable spending estimates. Users can mark a plan inactive to exclude it from their budget without deleting its details.

## Core features

- Register, sign in, restore a session and view the signed-in profile.
- Add, edit, deactivate and delete subscriptions. Each account sees only its own records.
- Search names, filter by category, cycle or status, and sort by amount, name or renewal date.
- Compare active monthly and annual estimates, explore category spending and see recent subscriptions.
- Review renewals in a selected UTC date window, including those due today.

## Technology and architecture

| Layer | Tools and responsibilities |
| --- | --- |
| Client | React, JavaScript, Vite, React Router and Tailwind CSS for pages and responsive layout |
| Presentation | Recharts for spending charts, Lucide React for icons, React Hot Toast for feedback |
| HTTP and session | Axios, React Context and protected routes |
| API | Node.js, Express, CORS, dotenv, bcryptjs and JSON Web Tokens |
| Persistence | MongoDB Atlas with Mongoose 9.13.6 and user-scoped queries |
| Verification | Node test runner, Supertest, Axios and a headless Chrome workflow |

```mermaid
flowchart LR
  UI["React pages and charts"] --> Client["Auth context and Axios"]
  Client -->|JSON and bearer JWT| API["Express routes"]
  API --> Auth["Registration and login"]
  API --> Guard["JWT and input validation"]
  Auth --> Users["User model"]
  Guard --> Controllers["Profile and subscription controllers"]
  Controllers --> Users
  Controllers --> Subs["Subscription model"]
  Users --> DB[("MongoDB")]
  Subs --> DB
```

The API assigns ownership from the authenticated user. All subscription operations include that user in the database filter. Spending totals use annual paise before conversion and rounding. The dashboard reloads API data after changes. Upcoming renewals use the stored next renewal date, with both boundary days included.

### Repository layout

```text
.
├── client/
│   ├── src/
│   │   ├── api/                  Axios client and subscription requests
│   │   ├── components/           Layout, editor, tables, charts and shared states
│   │   ├── contexts/             Authentication state
│   │   ├── hooks/                Session access, fetching and debounced search
│   │   ├── pages/                Account, dashboard, subscriptions, renewals, profile
│   │   ├── routes/               Protected route
│   │   ├── utils/                INR and UTC formatting
│   │   └── App.jsx               Route definitions
│   ├── test/                     Service integration and browser workflows
│   ├── vite.config.js
│   └── vercel.json               SPA fallback
├── server/
│   ├── src/
│   │   ├── config/               MongoDB connection
│   │   ├── controllers/          Auth, CRUD, spending and renewals
│   │   ├── middleware/           Authentication and validation
│   │   ├── models/               User and Subscription schemas
│   │   ├── routes/               Express routers
│   │   └── utils/                JWT and async error helpers
│   ├── test/                     Isolated MongoDB helper and API tests
│   └── server.js                 Express app and startup
├── docs/                         Local assessment material pending publication review
└── README.md
```

## Local installation

Use Node.js 24, npm 11 and a running MongoDB instance or an Atlas database. The integration tests also require a local `mongod` executable. Run commands from the repository root unless indicated otherwise.

```sh
npm ci --prefix server
npm ci --prefix server/test
npm install --prefix client
```

Supertest has a separate manifest under `server/test`. The client currently needs a registry-connected install to produce a portable lockfile.

### Environment variables

On a fresh checkout, create `server/.env` from [the server example](server/.env.example) and `client/.env.local` from [the client example](client/.env.example). Preserve any existing local configuration. Never commit real environment files.

**Server**

```dotenv
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/subtrack
JWT_SECRET=
CLIENT_ORIGIN=
```

Set `JWT_SECRET` to a long, randomly generated, private value before startup. Use a separate secret per environment. For Atlas, supply the connection URI only through server configuration. With no local origin configured, development CORS permits HTTP localhost and 127.0.0.1 origins with a port. Production requires one exact HTTPS origin, with no path or trailing slash.

**Client**

```dotenv
VITE_API_URL=http://localhost:5000/api
```

The API base includes `/api`. Vite embeds public configuration into the browser bundle. Keep all database credentials and signing keys on the server.

### Run both applications

Start the API in one terminal.

```sh
npm run dev --prefix server
```

The API starts after MongoDB connects. Check [the local health endpoint](http://localhost:5000/api/health). Use `npm start --prefix server` to run without nodemon.

Start the client in another terminal.

```sh
npm run dev --prefix client
```

Open [SubTrack locally](http://localhost:5173), or use the URL printed by Vite. Register an account and add a subscription. To verify a production bundle locally, run `npm run build --prefix client` followed by `npm run preview --prefix client`.

## REST API

All paths below are relative to `/api`. Send JSON bodies with `Content-Type: application/json`. Protected routes require `Authorization: Bearer <token>`.

| Method | Path | Access | Successful result |
| --- | --- | --- | --- |
| GET | `/health` | Public | 200 with status, message and timestamp |
| POST | `/auth/register` | Public | 201 with `{ token, user }` |
| POST | `/auth/login` | Public | 200 with `{ token, user }` |
| GET | `/auth/me` | JWT | 200 with `{ user }` |
| GET | `/subscriptions` | JWT | 200 with a filtered array |
| POST | `/subscriptions` | JWT | 201 with the saved record |
| GET | `/subscriptions/:id` | JWT | 200 with one owned record |
| PUT | `/subscriptions/:id` | JWT | 200 with the updated record, partial body supported |
| DELETE | `/subscriptions/:id` | JWT | 200 with a confirmation message |
| GET | `/subscriptions/stats` | JWT | 200 with active spending totals and category breakdown |
| GET | `/subscriptions/upcoming?days=30` | JWT | 200 with active renewals in ascending date order |

### Request examples

Registration uses the following shape. Replace the illustrative password field with a unique value. Login takes only the email and password.

```json
{
  "name": "Demo User",
  "email": "demo@example.test",
  "password": "<choose a private password>"
}
```

Passwords must be nonblank, at least six characters and at most 72 UTF-8 bytes. The public user object contains `id`, `name` and `email`.

A subscription request can include the following fields.

```json
{
  "name": "Design tools",
  "category": "Software",
  "amount": 1200,
  "billingCycle": "annual",
  "nextRenewalDate": "2030-04-15",
  "isActive": true,
  "notes": "Review before renewal"
}
```

- Required fields are name, category, amount, billing cycle and next renewal date. Status defaults to active and notes default to an empty string.
- Categories are Streaming, Software, Gaming, Cloud, Utilities and Other. The stored cycles are `monthly` and `annual`. The API also accepts `yearly` as an alias.
- Amount is a JSON number in INR from 0 through 10¹² with at most two decimal places. Use an ISO calendar date or a timestamp with a timezone.
- The server supplies `_id`, `user`, timestamps, `monthlyEquivalent` and `annualEquivalent`. Send only editable fields on updates, for example `{"isActive":false}`.
- Example list query — `GET /api/subscriptions?search=design&category=Software&billingCycle=annual&isActive=true&sort=amount:desc`. Search is literal, case-insensitive and limited to 100 characters. The default sort is `createdAt:desc`.
- Stats return `monthlyTotal`, `annualTotal`, `totalSubscriptions` and `categoryBreakdown`. Each category has monthly and annual estimates and a count.
- Upcoming defaults to 30 days. Use `days=0` for today. The server returns `daysUntilRenewal` and excludes inactive and overdue records.

Errors use `{"error":"message"}`. Common responses include 400 for invalid input, 401 for invalid credentials or tokens, 404 for missing or unowned records, 409 for duplicate email and 500 for server errors.

## Verification

The assessment review ran on Windows with Node 24.18.0 and npm 11.16.0. The API and service tests started isolated MongoDB processes on loopback with temporary storage and generated test credentials. They did not connect to the configured Atlas database.

| Command from repository root | Observed outcome |
| --- | --- |
| `npm test --prefix server` | Passed. Node reported 9 passes, including one parent and eight scenarios. Supertest was installed for this run. |
| `npm test --prefix client` | Passed. One Axios integration test exercised the real Express API and MongoDB. |
| `npm run build --prefix client` | Passed. Vite transformed 2,507 modules and produced `client/dist` in 1.73 seconds. |
| `npm run test:browser --prefix client` | Failed during Chrome initialization with `Chrome timeout Runtime.enable`. No viewport or chart rendering assertions completed. |
| `npm ci --offline --dry-run --ignore-scripts --prefix server` and the equivalent under `server/test` | Both dry runs passed. Both lockfiles match their manifests and contain public registry URLs and integrity hashes. Clean online installs remain unverified. |

The backend checks covered CORS preflight, health, password hashing, duplicate registration, invalid and expired tokens, ownership across two accounts, malformed input, CRUD, rounding, filtering and UTC renewal boundaries. The Axios test verified request and response shapes, session expiry and totals after changes.

During earlier development, a temporary DOM harness exercised the React forms, navigation, CRUD, dashboard refresh, logout and expiry against the isolated API. That harness is outside the committed test suite and could not measure layout. An earlier backend run used Node fetch when Supertest was unavailable.

Set `MONGOD_BINARY` to your local MongoDB executable if needed. The test helper defaults to MongoDB 8.3 on Windows and `mongod` on PATH elsewhere. For the browser workflow, set `CHROME_BIN` if Chrome is outside its default Windows location.

## Security Improvements

- Upgraded Mongoose from 8.24.15 to 9.13.6.
- Updated password hashing and timestamp middleware for Mongoose 9 compatibility.
- Replaced deprecated database update options.
- Verified JWT authentication and user-specific data isolation.
- All nine automated backend test results passed after the upgrade.
- Backend production dependency audit reported zero vulnerabilities using `npm audit --omit=dev`.

## Manual Production Testing

| Test | Result |
| --- | --- |
| Account registration | Passed |
| Login | Passed |
| Create subscription | Passed |
| Edit subscription | Passed |
| Delete subscription | Passed |
| Dashboard charts and calculations | Passed |
| Data persistence after refresh | Passed |
| Logout | Passed |

These checks were completed on the initial production deployment.

## Deployment instructions

The application has been deployed using Vercel, Render and MongoDB Atlas. The following instructions describe how to reproduce the deployment.

### Render API

1. Prepare a dedicated MongoDB database, limited database user and network access for the service.
2. Create a [Render Node web service](https://render.com/docs/web-services) with root directory `server`, build command `npm ci`, start command `npm start` and health path `/api/health`. Use Node 24 and let Render supply `PORT`.
3. Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET` and `CLIENT_ORIGIN` in the service settings. Reserve the frontend domain first. An example origin is `https://sub-track-fawn.vercel.app`. A missing or malformed production origin prevents startup.
4. Confirm the service connects to MongoDB and its HTTPS health endpoint returns 200. CORS controls browser access. JWT checks and ownership filters enforce access to private data.

### Vercel client

1. On a clean, registry-connected checkout, run `npm install --prefix client`. Review the generated lockfile, verify `npm ci --prefix client` and rerun the build on Linux before including the lockfile in the submission.
2. Configure [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) with root directory `client`, build command `npm run build` and output directory `dist`. Set `VITE_API_URL` to the public HTTPS backend base ending in `/api`.
3. Check that the Vercel production origin exactly matches Render's `CLIENT_ORIGIN`. The [SPA rewrite](client/vercel.json) serves the entry page on direct navigation. Preview domains are separate origins.
4. After deployment, verify direct reloads on `/subscriptions`, registration, sign-in, preflight, CRUD, dashboard refresh, renewals and logout. Check mobile and desktop layouts with non-sensitive test data.

## Remaining limitations

- Registry access was blocked in the Windows sandbox. The production build used locally cached packages. The client has no verified portable lockfile. An offline attempt omitted Linux dependencies, so that file was excluded. The backend production dependency audit now reports zero vulnerabilities. Frontend and development dependency security verification remains outstanding.
- Chrome could not initialize its renderer in the sandbox. The elevated retry failed during Windows process setup. Responsive breakpoints and visual chart output still require browser verification.
- JWTs expire after seven days. The client stores the token in sessionStorage, which is accessible to same-origin JavaScript. Sign-out removes the local copy without revoking the issued token. Passwords are never persisted by the client.
- Spending represents recurring estimates based on entered subscriptions. Renewal dates are user-maintained. No payment history or bank transactions are imported.

## Application Screenshots

### Login

![SubTrack Login](https://github.com/user-attachments/assets/71d79442-2678-4887-bd41-a6e9b7fba126)

### Registration

![SubTrack Registration](https://github.com/user-attachments/assets/498af642-f656-4edf-bfea-36d1916f58c0)

### Dashboard

Monthly and annual spending overview, category distribution, subscription costs and upcoming renewals.

![SubTrack Dashboard](https://github.com/user-attachments/assets/31279007-1121-444e-879a-d6f1ccdbbad0)

### Subscription Management

Create, edit, delete, search, filter and manage recurring subscriptions.

![SubTrack Subscriptions](https://github.com/user-attachments/assets/ed136cd8-267b-487e-b5d3-07ad3c9bfc12)

### Upcoming Renewals

Track upcoming subscription renewal dates and expenses.

![SubTrack Renewals](https://github.com/user-attachments/assets/f612bd46-f501-4900-a7fe-927490c20923)

### Mobile Responsive Interface

A responsive interface designed for desktop and mobile devices.

<img src="https://github.com/user-attachments/assets/9fb22584-863d-4c37-8154-747aeebe247a" alt="SubTrack Mobile Interface" width="350" />



## Code0 development experience

The independent checks below are observable code inspections or executed tests. They are separate from Code0's implementation summaries. No external reviewer sign-off is implied.

| Development task | How Code0 helped | Independent verification performed | Final outcome |
| --- | --- | --- | --- |
| Architecture and application planning | Broke the project into four phases and nine tasks covering the API, client, analytics and polish. | Compared the approved plan with the working tree, model fields, route registrations and client request paths. | Separate client and server projects with a shared REST contract. |
| Express backend scaffolding | Set up Express, JSON parsing, configuration, MongoDB connection and health routing. | Inspected startup order and exercised the health route against the imported Express app with isolated MongoDB. | Startup awaits MongoDB. The local health test returned 200. |
| Authentication and subscription API development | Implemented bcryptjs hashing, JWT middleware, user-scoped CRUD, filtering and spending calculations. | Checked stored hashes, duplicate accounts, forged and expired tokens, and access attempts from another account. | Authenticated requests operate on the owner's records. The tested cross-account requests were denied or returned empty lists. |
| Backend debugging, validation and automated testing | Traced broken validation calls, static routes intercepted by `/:id`, unsafe updates and date-boundary errors. Added isolated tests. | Ran negative input cases, preflight requests, spending assertions and renewals for today and the final included day. | All eight backend scenarios passed in the final local run. |
| React frontend development and API integration | Built the account forms, protected navigation, subscription editor, dashboard, renewals and centralized Axios client. | Ran the Axios suite, a temporary DOM workflow and the production build. Attempted the Chrome workflow separately. | The service integration and build passed. Browser rendering remains unverified. |



## CodeZero Development Evidence

The following screenshots document the original project planning
activities and subsequent implementation verification using CodeZero.

### Repository Analysis and Planning

![Repository Analysis](docs/codezero-evidence/01-repository-analysis.png)

![Development Plan](docs/codezero-evidence/02-development-plan.png)

### Architecture and Database Design

![Project Architecture](docs/codezero-evidence/03-project-architecture.png)

![Proposed Database Design](docs/codezero-evidence/04-database-design.png)

### REST API Design

![API Design](docs/codezero-evidence/05-api-design.png)

### Technology Selection

![Technology Stack](docs/codezero-evidence/06-technology-stack.png)

### Implementation Plan and Approval

![Plan Approval](docs/codezero-evidence/07-plan-approval.png)

### Final Backend Review

![Backend Review](docs/codezero-evidence/08-backend-review.png)

### Automated Testing and Security Verification

![Testing Verification](docs/codezero-evidence/09-testing-verification.png)

### Final Frontend Review

![Frontend Review](docs/codezero-evidence/10-frontend-review.png)

The planning screenshots represent the original design proposal.
The final implementation evolved through development,
debugging, testing and deployment.


The original OpenRouter session reached its daily free-request quota during backend development. Work resumed through Code0 with Codex after inspecting the existing files. Windows sandbox restrictions affected process startup, registry access and browser checks. Those constraints explain the outstanding verification items above.
