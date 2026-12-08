# SwiftParcel Courier Booking and Tracking System

## 1. Project description

SwiftParcel is a courier booking and tracking web application for customers and delivery agents. Customers can sign in, book parcels, view their parcel status, and cancel parcels that are still booked. Agents can update parcel status and toggle hub operations. The backend uses MongoDB for persistent data, a short-lived in-memory cache for hub results, and an asynchronous event listener to simulate a booking notification.

## 2. Technology stack

- **Frontend:** React, Vite, React Router
- **Backend:** Node.js, Express
- **Database/ODM:** MongoDB, Mongoose
- **Authentication:** JSON Web Tokens (JWT), bcryptjs
- **Caching:** node-cache, 60-second default TTL
- **Background processing:** Node.js EventEmitter
- **API testing:** Postman (or an equivalent REST client)

## 3. Project folder structure

```text
swiftparcel/
├── backend/
│   ├── config/          # MongoDB connection and node-cache setup
│   ├── controllers/     # Authentication, hub and parcel request handlers
│   ├── events/          # Shared parcel EventEmitter instance
│   ├── listeners/       # Asynchronous notification listener
│   ├── middleware/      # Logging, authentication, authorization and errors
│   ├── models/          # Customer, Hub and Parcel Mongoose schemas
│   ├── routes/          # Versioned API route definitions
│   ├── .env.example     # Environment variable template
│   ├── seed.js          # Idempotent hub seed script
│   └── server.js        # Express configuration and startup
├── frontend/
│   ├── src/
│   │   ├── components/  # Shared navigation, parcel card and route guard
│   │   ├── context/     # Global authentication state
│   │   ├── pages/       # Login, booking, parcels and agent pages
│   │   ├── App.jsx      # Client-side routes and lazy AgentPanel route
│   │   └── main.jsx     # React, Router and AuthProvider entry point
│   ├── .env             # Frontend API URL (no secret)
│   └── package.json
└── README.md
```

## 4. Prerequisites

- Node.js compatible with the installed Vite version (Node.js 20.19+ or 22.12+ recommended)
- npm
- MongoDB Community Server running locally, or a MongoDB Atlas cluster
- Postman for manual API tests

## 5. MongoDB setup

1. Start a local MongoDB server or create an Atlas cluster.
2. Create/use a database named `swiftparcel` by including it in the connection URI.
3. For Atlas, allow the development machine's IP in Network Access and create a database user.
4. Put the URI in `backend/.env` as `MONGO_URI`.
5. Seed the hubs after configuring the backend environment:

```powershell
cd .\backend
npm run seed
```

The seed script upserts three sample hubs by name and city, so running it again does not duplicate them. One seeded hub is non-operational. Inspect the `hubs` collection in MongoDB Compass to confirm the records and `isOperational` values.

## 6. Backend installation and run

From the project root in PowerShell:

```powershell
cd .\backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` with real local credentials and configuration, then seed and start the backend:

```powershell
npm run seed
npm run dev
```

For a non-watch start, use `npm start`. The default server URL is `http://localhost:5000`; the server connects to MongoDB before listening.

## 7. Frontend installation and run

Open a second terminal from the project root:

```powershell
cd .\frontend
npm install
npm run dev
```

Open the local URL printed by Vite, commonly `http://localhost:5173`. To create the production build:

```powershell
npm run build
```

The frontend reads the backend origin from `frontend/.env`. Restart Vite after changing environment variables.

## 8. Environment variables

### Backend: `backend/.env`

Copy `backend/.env.example` to `backend/.env` and set values appropriate to the local machine. Example format:

```env
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=replace_with_a_long_random_secret
PORT=5000
```

For Atlas, replace `MONGO_URI` with the Atlas URI. Do not commit the real `.env` file or expose the JWT secret. The backend refuses to start without `JWT_SECRET`.

### Frontend: `frontend/.env`

```env
VITE_API_URL=http://localhost:5000
```

This value is the backend origin; frontend requests append `/api/v1` and the relevant endpoint. `VITE_` variables are public browser configuration and must not contain secrets.

## 9. API endpoints

All endpoints are prefixed with `http://localhost:5000/api/v1`. Authenticated requests require `Authorization: Bearer <JWT>`.

| Method | URL | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a customer; supplied role is ignored |
| POST | `/auth/login` | Public | Verify credentials and return a one-hour JWT |
| GET | `/hubs` | Public | List hubs; response is cached and includes `X-Cache` |
| PATCH | `/hubs/:id` | Agent | Toggle the hub's `isOperational` value and invalidate the hubs cache |
| POST | `/parcels` | Customer | Validate and book a parcel; calculate charge on the server |
| GET | `/parcels/my` | Customer | List the signed-in customer's parcels, newest first |
| PATCH | `/parcels/:id/cancel` | Customer, owner only | Cancel a parcel only while its status is `booked` |
| PATCH | `/parcels/:id/status` | Agent | Move a parcel to its next allowed status |

Parcel status progression is `booked` → `in-transit` → `out-for-delivery` → `delivered`. A parcel cannot skip or move backwards through these statuses. The customer cancellation endpoint changes `booked` to `cancelled`.

## 10. JWT authentication

After a successful login, the backend returns a JWT containing the customer's database ID and role. The token expires after one hour. Protected API calls send it in the `Authorization: Bearer <JWT>` header; `authGuard` verifies it with `JWT_SECRET` and attaches `{ id, role }` to `req.user`. `authorize` then checks whether the user's role is permitted for the requested route. Passwords are hashed with bcryptjs, and password hashes are excluded from normal customer queries and API responses. Public registration always creates a customer; it cannot create an agent.

## 11. Express middleware pipeline

The server applies middleware in this order:

1. **CORS** enables cross-origin frontend requests and exposes the `X-Cache` response header.
2. **Request logger** records method, path, status and response time when the response finishes.
3. **`express.json()`** parses JSON request bodies.
4. **Routers** handle `/api/v1/auth`, `/api/v1/hubs` and `/api/v1/parcels`; route-specific auth, role and parcel validation middleware runs as configured.
5. **404 handler** returns structured JSON for unknown routes.
6. **Global error handler** maps Mongoose validation and cast errors to HTTP 400, duplicate-key errors to 409, malformed JSON to 400, and other errors to a server error response.

Error responses use `{ "success": false, "message": "..." }`.

## 12. Mongoose schemas and validation

All three schemas use Mongoose timestamps (`createdAt` and `updatedAt`).

- **Customer:** required name, unique required lowercase email, required password excluded from query results by default, optional phone, and role limited to `customer`, `agent`, or `admin` (default `customer`).
- **Hub:** required name and city, required six-digit pincode, and `isOperational` defaulting to `true`. A unique compound index prevents duplicate hub names in the same city.
- **Parcel:** unique required tracking ID; required references to Customer and origin Hub; required destination; weight from 0.1 to 30 kg; service type `standard` or `express`; non-negative charge; and status limited to `booked`, `in-transit`, `out-for-delivery`, `delivered`, or `cancelled`. Service defaults to `standard`, status defaults to `booked`. A compound `{ customerId: 1, createdAt: -1 }` index supports newest-first customer parcel lookups.

The parcel booking middleware checks that destination is non-empty, weight is numeric, and service type is valid before database calls. Booking also requires an existing operational origin hub. The server calculates the charge as `round(50 + 20 × weightKg)` for standard service and `round((50 + 20 × weightKg) × 1.5)` for express.

## 13. Richardson Maturity Model

**Level 2 — HTTP verbs and resource-based URLs.**
The API exposes resources through URLs and uses HTTP methods such as GET, POST and PATCH with meaningful status codes; it does not provide hypermedia controls required for Level 3.

## 14. Bundle size comparison: before and after lazy loading

Run `npm run build` in `frontend` and record the values reported by Vite. Compare the same unit and measurement type (raw or gzip) in both builds. The lazy-loaded build should contain a separate `AgentPanel-*.js` asset under `frontend/dist/assets/`.

| Build | Main JavaScript bundle | AgentPanel separate chunk | Total JavaScript |
|---|---:|---:|---:|
| Before lazy loading (static import) | **[ENTER ACTUAL SIZE]** | No separate chunk | **[ENTER ACTUAL SIZE]** |
| After lazy loading (`React.lazy`) | **[ENTER ACTUAL SIZE]** | **[ENTER ACTUAL SIZE]** | **[ENTER ACTUAL SIZE]** |

To confirm deferred loading, open browser developer tools → Network, clear the log, and visit a non-agent route: the AgentPanel chunk should not load. Open `/agent` with an agent account and confirm the `AgentPanel-*.js` request appears. The build output proves chunk separation; the Network panel demonstrates when it is requested.

## 15. Cache performance measurements

Record actual Postman response times and verify `X-Cache` for each request. To collect MISS samples, restart the backend before each measured GET to clear its in-memory cache. For HIT samples, request once to prime the cache, then measure three subsequent GET requests before the 60-second TTL expires. Use the same environment and response payload for comparable results.

| Cache result | Request 1 (ms) | Request 2 (ms) | Request 3 (ms) | Average (ms) |
|---|---:|---:|---:|---:|
| MISS (`X-Cache: MISS`) | **[ENTER]** | **[ENTER]** | **[ENTER]** | **[CALCULATE]** |
| HIT (`X-Cache: HIT`) | **[ENTER]** | **[ENTER]** | **[ENTER]** | **[CALCULATE]** |

**Interpretation:** In this test, the measured average HIT time was **[ENTER HIT AVERAGE] ms** compared with **[ENTER MISS AVERAGE] ms** for MISS requests, so the recorded results **[STATE WHETHER THEY SHOW AN IMPROVEMENT]**.

## 16. EventEmitter background notification

After a parcel is saved, the parcel controller emits `parcel-booked` with the tracking ID, destination city and customer email. A shared custom Node.js EventEmitter instance delivers this event to the notification listener, which is registered once when the server starts. The listener defers processing, logs `[NOTIFY] start`, simulates an SMS with a two-second delay, and logs `[NOTIFY] done`; errors in the background handler are logged. The HTTP booking response does not wait for notification completion, so the request logger should record the completed POST before the `[NOTIFY] done` message. This in-process event is for the practical demonstration and is not a durable queue.

## 17. Scaling analysis: three backend instances

With three instances, `node-cache` is local to each process, so one instance can hold stale hub data after another instance changes it; Redis would provide a shared cache.  
An in-process EventEmitter only reaches listeners in its own instance, and an instance crash can lose the event; RabbitMQ can distribute and retain messages for workers.  
Using shared Redis and RabbitMQ services lets instances use consistent cache data and process notifications outside the request-serving process.  
This supports stateless service design: instances do not rely on their local cache or event state, so a load balancer can route requests to any healthy instance and instances can be replaced or scaled independently.

## 18. Postman testing instructions

Set a Postman environment variable such as `baseUrl` to `http://localhost:5000/api/v1`. Start MongoDB and the backend before sending requests.

1. **Register a customer:** `POST {{baseUrl}}/auth/register`, JSON body:
   ```json
   {
     "name": "Student",
     "email": "student@example.com",
     "password": "replace-with-a-test-password"
   }
   ```
   Public registration creates customers only. Use a unique email or handle a duplicate response.
2. **Login:** `POST {{baseUrl}}/auth/login` with the registered email and password. Save the returned `token`; use it as a Bearer token for customer requests.
3. **List hubs:** `GET {{baseUrl}}/hubs`. Check status 200 and `X-Cache`: first request after a cache clear is MISS; repeat within 60 seconds for HIT.
4. **Book a parcel:** `POST {{baseUrl}}/parcels`, customer Bearer token, JSON body:
   ```json
   {
     "originHubId": "REPLACE_WITH_AN_OPERATIONAL_HUB_OBJECT_ID",
     "destinationCity": "Ahmedabad",
     "weightKg": 2,
     "serviceType": "express"
   }
   ```
   Expected success status is 201. Copy the returned parcel `_id` and `trackingId`. Charge is calculated by the backend.
5. **List customer parcels:** `GET {{baseUrl}}/parcels/my` with the customer token.
6. **Cancel a parcel:** `PATCH {{baseUrl}}/parcels/REPLACE_WITH_PARCEL_ID/cancel` with the owning customer's token. Only a booked parcel can be cancelled.
7. **Agent tests:** create/configure an agent account separately with role `agent` as required by the examination paper; do not use public registration for this. Login as the agent and use its Bearer token for `PATCH {{baseUrl}}/hubs/REPLACE_WITH_HUB_ID` and `PATCH {{baseUrl}}/parcels/REPLACE_WITH_PARCEL_ID/status`. For the status request, send the next allowed status, for example `{ "status": "in-transit" }` when the current status is `booked`.

Use actual ObjectIds from MongoDB or API responses in place of the marked values. Test invalid data and unauthorized roles as well as successful requests.

## 19. GitHub repository submission

1. Create a GitHub repository using the repository name required by the examination instructions; do not include database credentials or secrets.
2. The root `.gitignore` excludes `.env` and `.env.*` files while allowing `.env.example`. Before committing, run `git status` and confirm that `backend/.env` is not staged; keep the safe `backend/.env.example` template.
3. Initialize and push the project if it is not already connected to a repository:
   ```powershell
   git init
   git add .
   git status
   git commit -m "Complete SwiftParcel examination project"
   git branch -M main
   git remote add origin <YOUR_GITHUB_REPOSITORY_URL>
   git push -u origin main
   ```
4. Replace `<YOUR_GITHUB_REPOSITORY_URL>` with the URL of the repository you actually created. If a Git repository and remote already exist, inspect them first and push to the intended remote rather than initializing another repository.
5. Submit the real repository URL and any required screenshots/Postman collection through the examination submission channel. Do not report a URL or commit identifier until it exists.
