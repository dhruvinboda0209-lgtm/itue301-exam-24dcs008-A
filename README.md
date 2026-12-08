# MediSlot – Clinic Appointment Booking System

**ITUE301 – Advanced Web Development Frameworks · Open-Book Practical Examination (Set B)**  
**CSPIT, CHARUSAT**

MediSlot is a full-stack clinic appointment booking platform built with React (Vite), Express.js, and MongoDB (Mongoose). Patients can register, log in, book in-person or video consultations with automatic fee calculation, filter and cancel appointments, and doctors can manage consultation status transitions and availability.

---

## 1. Technology Stack

- **Frontend:** React 19, Vite 6, React Router DOM 7, Context API (`useState` + `useContext`), `React.lazy` & `Suspense`, Fetch API, CSS
- **Backend:** Node.js, Express.js, Mongoose, `jsonwebtoken` (JWT), `bcrypt`, `node-cache`, Node.js `EventEmitter`, `cors`, `dotenv`
- **Database:** MongoDB

---

## 2. Project Folder Structure

```text
AWD-PRACTICAL-EXAM/
├── backend/
│   ├── config/db.js
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointments.js
│   │   ├── auth.js
│   │   └── doctors.js
│   ├── scripts/seedDoctors.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── styles/app.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
├── 24DCS008_SetB_Report.pdf
└── README.md
```

---

## 3. MongoDB Setup

1. **Local MongoDB:** Ensure the MongoDB Server service is running on `mongodb://127.0.0.1:27017` (database name: `medislot`).
2. **MongoDB Atlas (Optional):** Create a cluster, copy the connection string, and replace `MONGO_URI` in `backend/.env`.

---

## 4. Environment Variables

Copy the example files before running the project (never commit real `.env` files):

### `backend/.env` (from `backend/.env.example`)
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=replace_with_a_secure_secret
```

### `frontend/.env` (from `frontend/.env.example`)
```env
VITE_API_URL=http://localhost:5000/api/v1
```

---

## 5. Installation & Run Commands

### Backend
```bash
cd backend
npm install
npm run seed          # Seeds doctors into MongoDB (including 1 unavailable doctor)
npm run seed:doctor   # Safely seeds a dev doctor login account (doctor@medislot.com) if absent
npm start             # Starts Express API via node server.js on http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
npm run dev       # Starts Vite dev server on http://localhost:5173
npm run build     # Creates production bundle in frontend/dist
```

---

## 6. REST API Endpoints (`/api/v1/`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash, `role` forced to `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password, issue 1h JWT containing `{ id, role }` |
| `GET` | `/api/v1/doctors` | Public | List doctors with fees (cached 60s via `node-cache`) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Book appointment (server fee calc, clash check, emits event) |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient's appointments (newest first, populated) |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel own `booked` appointment (403 if not owner, 400 if not `booked`) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status forward (`booked → checked-in → in-consultation → completed`) |

### Testing Registration, Login, and Doctor Role
1. Register a patient via the UI (`/` → **Patient Login** → **Register**) or `POST /api/v1/auth/register` with `{ name, email, password, phone }`.
2. Log in via **Patient Login** or **Doctor Login** on `/` (or `POST /api/v1/auth/login`) to receive a 1h JWT token.
3. To create a doctor login account safely for development/testing, run `npm run seed:doctor` in `backend/` (creates `doctor@medislot.com` / `Doctor@123` with `role: "doctor"` only if it does not already exist; configurable via `DOCTOR_SEED_EMAIL` and `DOCTOR_SEED_PASSWORD` in `.env`), or update an existing user's `role` directly in MongoDB:
   ```js
   db.users.updateOne({ email: "doctor@medislot.com" }, { $set: { role: "doctor" } })
   ```

---

## 7. Richardson Maturity Model (Task 3)

This API reaches **Level 2** of the Richardson Maturity Model.  
It models distinct domain resources (`/doctors`, `/appointments`, `/auth`) and uses appropriate HTTP verbs (`GET`, `POST`, `PATCH`) together with meaningful HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing HATEOAS hypermedia links (Level 3).

---

## 8. Lazy-Loading Bundle-Size Comparison (Task 2)

Measured using `npm run build` (`vite build`) in `frontend/`:

| Build Stage | Main JS Bundle (`index-*.js`) | Lazy Chunk (`DoctorPanel-*.js`) |
|---|---|---|
| Before `React.lazy` + `Suspense` | `279.19 kB` (gzip: `87.80 kB`) | None (bundled into main chunk) |
| After `React.lazy` + `Suspense` | `279.21 kB` (gzip: `88.12 kB`) | `2.29 kB` (gzip: `1.03 kB`) |

### Capturing Browser Network Evidence (Slow 3G)
1. Run `npm run build && npm run preview` in `frontend/`.
2. Open Chrome DevTools → **Network** tab → set throttling to **Slow 3G** and filter by **JS**.
3. Load `/` and `/my-appointments` — `DoctorPanel-*.js` is not downloaded.
4. Navigate to `/doctor` (logged in as a doctor) — observe `DoctorPanel-*.js` downloading on demand while `"Loading doctor tools…"` renders as fallback.

---

## 9. Cache Performance Evidence (Task 5)

`GET /api/v1/doctors` caches the MongoDB query under key `doctors:all` with a 60-second TTL (`node-cache`) and sets `X-Cache: MISS` or `X-Cache: HIT`.

### Measured Cache Response Times (`GET /api/v1/doctors`)

Measured across 3 cache-invalidated `MISS` requests and 3 subsequent `HIT` requests against the running Express + MongoDB server:

| Run # | `X-Cache: MISS` Response Time (ms) | `X-Cache: HIT` Response Time (ms) |
|---|---|---|
| 1 | `5.53` | `2.56` |
| 2 | `4.32` | `2.11` |
| 3 | `4.50` | `1.81` |
| **Average** | **`4.78 ms`** | **`2.16 ms`** |

**Interpretation:** Cache HIT responses are more than twice as fast on average (`2.16 ms` vs `4.78 ms`) because `node-cache` serves the doctor list directly from process RAM instead of performing a MongoDB network round-trip and query execution. (Capture Postman screenshots of `X-Cache: MISS` and `X-Cache: HIT` headers for the PDF report.)

---

## 10. EventEmitter Asynchronous Execution (Task 5)

When `POST /api/v1/appointments` saves a booking, it emits `appointment-booked` on the shared `AppointmentEmitter` singleton (`events/appointmentEvents.js`) and immediately returns HTTP `201`. The listener (`listeners/reminderListener.js`) logs `[REMINDER] start`, awaits a 2-second simulated SMS delay, and logs `[REMINDER] done` without blocking the HTTP response, so `requestLogger` records `[POST] [/api/v1/appointments] [201]` before `[REMINDER] done` appears in the console.

---

## 11. Scaling Analysis (Task 5)

Running 3 backend instances behind a load balancer breaks all three in-process mechanisms because each instance has isolated memory and independent execution: `node-cache` becomes inconsistent across instances (invalidating on instance A leaves stale data on instances B and C), the in-process `EventEmitter` only notifies listeners on the instance that handled the request (losing events on crash or restart), and in-memory/application-level slot-clash checks race when two patients book the same slot concurrently on different instances. To restore **stateless service design**, replace `node-cache` with a shared distributed cache like **Redis**, replace the in-process `EventEmitter` with a durable shared message broker/queue (e.g., **RabbitMQ**, **BullMQ/Redis**, or **Kafka**), and enforce slot uniqueness atomically at the database layer using a **partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` (where `status != 'cancelled'`) or MongoDB transactions.
