# Job Application Portal — Implementation Plan

A clean, production-ready **RESTful API** built with **Node.js, Express.js, MongoDB (Mongoose), Multer, and JWT** for candidates to register, log in, upload resumes, browse sample job listings, apply to jobs, and track submitted applications.

---

## 1. Project Objectives & Deliverables Checklist

Derived directly from the project specification:

- **Core Candidate Flows**
  - [x] Register and log in securely using JWT authentication
  - [x] Upload (and replace/view) candidate resume files via Multer
  - [x] Browse job listings populated with sample jobs
  - [x] Submit job applications (preventing duplicate applications)
  - [x] View submitted applications and their status
- **Required Deliverables**
  - [x] Complete, clean source code in a GitHub-ready repository
  - [x] Detailed `README.md` (setup/installation instructions + API docs with sample request/response JSON)
  - [x] `.env.example` documenting all required keys and secrets
  - [x] Postman API collection (`postman/job-application-portal.postman_collection.json`) with environment variables and auto-saved JWT token
  - [x] Deployment-ready setup (health check endpoint, environment config, graceful shutdown, Render/Railway + MongoDB Atlas instructions)

---

## 2. Technology Stack

| Layer | Choice | Why |
| :--- | :--- | :--- |
| **Runtime** | Node.js (v18+ / v20+ LTS) | Stable LTS runtime |
| **Framework** | Express.js | Lightweight, industry-standard REST framework |
| **Database & ODM** | MongoDB + Mongoose | Schema validation, indexing, clean population |
| **Authentication** | `jsonwebtoken` + `bcryptjs` | Stateless JWT auth + salted password hashing |
| **File Uploads & Storage** | `multer` + `cloudinary` | Multer (`memoryStorage`) validates uploads; Cloudinary persists resumes in the cloud |
| **Validation** | `zod` | Concise, declarative schema validation for body/params/query |
| **Security & Ops** | `helmet`, `cors`, `express-rate-limit`, `morgan`, `dotenv` | HTTP security headers, CORS, brute-force protection, request logging |
| **Testing** | `jest` + `supertest` | Fast API integration and unit testing |

---

## 3. Architecture & Design Principles

The application follows a **pragmatic 3-layer Express architecture** (`Routes → Controllers → Services → Models`) that keeps responsibilities strictly separated without unnecessary boilerplate:

1. **`app.js` vs `server.js` separation**: `src/app.js` configures Express middlewares and routes without starting the HTTP server, allowing integration tests (`supertest`) to run cleanly and `server.js` to handle database startup and graceful shutdown.
2. **Thin Controllers, Focused Services**:
   - **Validators** check incoming request payloads before reaching controllers.
   - **Controllers** extract validated inputs and return standardized HTTP responses.
   - **Services** contain all business rules (password checks, duplicate application prevention, resume cleanup, ownership checks).
   - **Models** define schemas, indexes, and persistence hooks.
3. **Standardized Response & Error Pipeline**:
   - All responses share a consistent structure: `{ success, message, data, meta? }`.
   - `asyncHandler` wraps async controllers so errors flow automatically into a single global `error.middleware.js` that cleanly formats `ApiError`, Zod validation errors, Mongoose errors (`CastError`, `11000` duplicate key), Multer upload errors (`LIMIT_FILE_SIZE`, invalid file type), and JWT errors.
4. **Fail-Fast Environment Config**: `src/config/env.js` validates required environment variables (`MONGODB_URI`, `JWT_SECRET`, etc.) at boot.
5. **Cloud Resume Storage (Multer + Cloudinary, No Local Disk)**: Multer uses `memoryStorage()` to validate file extensions (`.pdf`, `.doc`, `.docx`), MIME types, and size (`5 MB`) in memory—never writing files to local disk. `storage.service.js` streams the buffer to Cloudinary (`resource_type: 'raw'`, folder `job-portal/resumes`, UUID `public_id`), and replacing a resume deletes the previous asset from Cloudinary.

---

## 4. Directory & File Structure

```text
job-application-portal/
├── .env                            # Local environment variables (gitignored; pre-filled with placeholders)
├── .env.example                    # Sample environment variables (committed)
├── .gitignore                      # Ignores node_modules, .env, coverage
├── package.json                    # Scripts (start, dev, seed, test) & dependencies
├── README.md                       # Setup guide + complete API docs + sample JSON
├── IMPLEMENTATION_PLAN.md          # This architectural plan
│
├── postman/
│   └── job-application-portal.postman_collection.json
│
├── src/
│   ├── server.js                   # Entry point: loads env, connects DB, starts server, handles SIGINT/SIGTERM
│   ├── app.js                      # Express app: security middlewares, routes, 404 & error handlers
│   │
│   ├── config/
│   │   ├── env.js                  # Centralized & validated environment variables
│   │   ├── db.js                   # Mongoose connection helper
│   │   ├── cloudinary.js           # Cloudinary SDK configuration
│   │   └── multer.js               # Multer memoryStorage, fileFilter (PDF/DOC/DOCX), 5MB limit
│   │
│   ├── models/
│   │   ├── User.js                 # Candidate schema (name, email, hashed password, resume metadata)
│   │   ├── Job.js                  # Job listing schema (title, company, location, type, salary, description)
│   │   └── Application.js          # Application schema (candidate ref, job ref, resume snapshot, status)
│   │
│   ├── validators/
│   │   ├── auth.validator.js       # Zod schemas for register & login
│   │   ├── job.validator.js        # Zod schemas for job listing filters & ID params
│   │   └── application.validator.js# Zod schemas for submitting & fetching applications
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.js      # Verifies Bearer JWT and attaches req.user
│   │   ├── validate.middleware.js  # Runs Zod schemas against body/query/params
│   │   ├── upload.middleware.js    # Wraps Multer upload.single('resume') with clean error handling
│   │   └── error.middleware.js     # notFoundHandler + global errorHandler
│   │
│   ├── services/
│   │   ├── auth.service.js         # Register, login, JWT generation, current user lookup
│   │   ├── storage.service.js      # Upload resume buffer to Cloudinary & delete old Cloudinary assets
│   │   ├── user.service.js         # Resume upload/replacement & resume metadata/URL lookup
│   │   ├── job.service.js          # Paginated/filtered job listing & single job fetch
│   │   └── application.service.js  # Submit application, duplicate check, list/get own applications
│   │
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── job.controller.js
│   │   └── application.controller.js
│   │
│   ├── routes/
│   │   ├── index.js                # Mounts /health, /auth, /users, /jobs, /applications under /api/v1
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── job.routes.js
│   │   └── application.routes.js
│   │
│   ├── utils/
│   │   ├── ApiError.js             # Custom operational error class with HTTP statusCode
│   │   ├── ApiResponse.js          # Uniform JSON response formatter
│   │   └── asyncHandler.js         # Express async route wrapper
│   │
│   └── seeds/
│       └── seedJobs.js             # Idempotent script populating 8–10 realistic sample jobs
│
└── tests/
    ├── auth.test.js                # Register, login, protected route checks
    ├── jobs.test.js                # Job listing, filtering, single job fetch
    └── applications.test.js        # Resume upload, apply, duplicate prevention, view applications
```

---

## 5. Database Schema Design (MongoDB / Mongoose)

### 5.1 `User` (`users`)
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `name` | `String` | Required, trimmed, 2–80 chars |
| `email` | `String` | Required, unique, lowercase, trimmed |
| `password` | `String` | Required, min 6 chars, `select: false`, hashed via `pre('save')` with `bcryptjs` |
| `phone` | `String` | Optional, trimmed |
| `resume` | `Object` | `{ url, publicId, originalName, mimeType, size, uploadedAt }` (nullable until uploaded) |
| `createdAt` / `updatedAt` | `Date` | Mongoose `timestamps: true` |

### 5.2 `Job` (`jobs`)
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `title` | `String` | Required, trimmed |
| `company` | `String` | Required, trimmed |
| `location` | `String` | Required, trimmed (e.g., `"Remote"`, `"Ahmedabad, India"`) |
| `jobType` | `String` | Enum: `full-time`, `part-time`, `internship`, `contract`, `remote` |
| `salaryRange` | `String` | Optional (e.g., `"₹15,000 - ₹25,000 / month"`) |
| `description` | `String` | Required |
| `requirements` | `[String]` | Default `[]` |
| `isActive` | `Boolean` | Default `true` |
| `createdAt` / `updatedAt` | `Date` | Mongoose `timestamps: true` |

### 5.3 `Application` (`applications`)
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `candidate` | `ObjectId` | Ref `User`, required, indexed |
| `job` | `ObjectId` | Ref `Job`, required, indexed |
| `resume` | `Object` | Snapshot of Cloudinary resume used (`url`, `publicId`, `originalName`, `mimeType`, `size`) |
| `coverLetter` | `String` | Optional, max 2000 chars |
| `status` | `String` | Enum: `submitted`, `under_review`, `shortlisted`, `rejected`, `withdrawn` (default `submitted`) |
| `createdAt` / `updatedAt` | `Date` | Mongoose `timestamps: true` |

> **Compound Unique Index**: `{ candidate: 1, job: 1 }` with `{ unique: true }` prevents a candidate from applying to the same job twice, even under concurrent requests.

---

## 6. RESTful API Endpoints (`/api/v1`)

### Health Check
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Returns service & DB status (used for monitoring/deployment) |

### Authentication (`/api/v1/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register candidate account, return user profile + JWT |
| `POST` | `/api/v1/auth/login` | Public | Authenticate with email & password, return user profile + JWT |
| `GET` | `/api/v1/auth/me` | Private (JWT) | Return authenticated candidate's profile |

### Candidate Resume (`/api/v1/users`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/users/resume` | Private (JWT) | Upload or replace resume to Cloudinary (`multipart/form-data`, key: `resume`, PDF/DOC/DOCX, max 5MB) |
| `GET` | `/api/v1/users/resume` | Private (JWT) | Get resume metadata & Cloudinary URL (or redirect to file with `?download=true`) |

### Job Listings (`/api/v1/jobs`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/jobs` | Public | List active jobs (supports `?search=`, `?location=`, `?jobType=`, `?page=`, `?limit=`) |
| `GET` | `/api/v1/jobs/:id` | Public | Get details of a single active job |

### Job Applications (`/api/v1/applications`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/applications` | Private (JWT) | Apply to a job (`jobId`, optional `coverLetter`). Uses uploaded profile resume (or optional `resume` file attached in the same request) |
| `GET` | `/api/v1/applications` | Private (JWT) | List all applications submitted by the logged-in candidate (populated with job info, sorted newest first) |
| `GET` | `/api/v1/applications/:id` | Private (JWT) | View single submitted application (enforces candidate ownership) |
| `PATCH` | `/api/v1/applications/:id/withdraw` | Private (JWT) | Withdraw an active application owned by the candidate |

---

## 7. Security & Best Practices Checklist

- **Password Security**: Hash passwords with `bcryptjs` (salt rounds = 10); never select or serialize `password` in API responses.
- **JWT Auth**: Sign tokens with `HS256`, configurable expiry (`7d`), and verify via `Authorization: Bearer <token>` middleware.
- **Rate Limiting**: Apply `express-rate-limit` on `/api/v1/auth/*` to mitigate brute-force login/registration attempts.
- **File Upload Safety**:
  - Use `multer.memoryStorage()` (zero local disk writes).
  - Allow only `.pdf`, `.doc`, `.docx` extensions and matching MIME types (`application/pdf`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`).
  - Upload to Cloudinary (`resource_type: 'raw'`) using a `crypto.randomUUID()` + extension `public_id` so user-supplied filenames never collide or cause path issues.
  - Enforce `5 MB` file size limit and delete the previous Cloudinary asset when a candidate replaces their resume.
- **Input Validation**: Validate every request body, route param (including MongoDB `ObjectId` format), and query param using Zod before hitting services.
- **HTTP Hardening**: `helmet()` headers, configurable `cors()`, JSON payload size limit (`express.json({ limit: '16kb' })`).

---

## 8. Phased Implementation Plan

### Phase 1: Project Initialization & Core Infrastructure
1. Initialize `package.json` with scripts:
   - `start`: `node src/server.js`
   - `dev`: `nodemon src/server.js`
   - `seed`: `node src/seeds/seedJobs.js`
   - `test`: `jest --runInBand`
2. Create `.gitignore`, `.env`, and `.env.example` (`PORT`, `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `MAX_FILE_SIZE_MB`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
3. Build `src/config/env.js`, `src/config/db.js`, `src/utils/ApiError.js`, `src/utils/ApiResponse.js`, `src/utils/asyncHandler.js`.
4. Build `src/middlewares/error.middleware.js` and `src/middlewares/validate.middleware.js`.
5. Wire `src/app.js` and `src/server.js` with `GET /api/v1/health`.

### Phase 2: Authentication Module (`User` + JWT)
1. Create `src/models/User.js` with password hashing pre-save hook and `comparePassword` instance method.
2. Create `src/validators/auth.validator.js` (register & login schemas).
3. Create `src/middlewares/auth.middleware.js` to validate JWT and load candidate into `req.user`.
4. Implement `auth.service.js`, `auth.controller.js`, and `auth.routes.js`.

### Phase 3: Resume Upload Module (Multer + Cloudinary)
1. Configure `src/config/multer.js` with `memoryStorage()`, MIME/extension filter, and `5 MB` limit.
2. Configure `src/config/cloudinary.js` and `src/services/storage.service.js` (`uploadResumeBuffer` via `upload_stream` with `resource_type: 'raw'`, and `deleteResumeByPublicId`).
3. Create `src/middlewares/upload.middleware.js` to wrap Multer and forward Multer errors cleanly to `error.middleware.js`.
4. Implement `user.service.js` (upload to Cloudinary, store `{ url, publicId, ... }`, delete previous Cloudinary resume if replacing) and `user.controller.js` + `user.routes.js`.

### Phase 4: Jobs Module & Sample Data Seeding
1. Create `src/models/Job.js`.
2. Create `src/validators/job.validator.js`, `job.service.js` (search/filter/pagination), `job.controller.js`, `job.routes.js`.
3. Create `src/seeds/seedJobs.js` with 8–10 realistic sample jobs (e.g., Node.js Developer Intern, Backend Engineer, Full Stack Intern, etc.) that can be run safely multiple times via `npm run seed`.

### Phase 5: Job Applications Module
1. Create `src/models/Application.js` with `{ candidate, job }` unique compound index.
2. Create `src/validators/application.validator.js`.
3. Implement `application.service.js`:
   - Verify target job exists and `isActive === true`.
   - Ensure candidate has a resume (either uploaded in this request or already saved on profile).
   - Prevent duplicate application with clear `409 Conflict` error.
   - Save resume snapshot onto application record.
   - Provide `getMyApplications`, `getApplicationById` (ownership verified), and `withdrawApplication`.
4. Wire `application.controller.js` and `application.routes.js`.

### Phase 6: Testing, Documentation & Deliverables
1. Write automated tests in `tests/` covering registration, login, resume upload, job listing, applying, duplicate application rejection, and viewing submitted applications.
2. Generate `postman/job-application-portal.postman_collection.json` covering every endpoint with sample payloads and test scripts that automatically set `{{token}}` on register/login.
3. Write a comprehensive `README.md` containing:
   - Project overview & architecture summary
   - Prerequisites & local setup instructions (`.env` setup, `npm run seed`, `npm run dev`)
   - Complete API endpoint documentation with sample request & response JSON
   - Deployment guide (MongoDB Atlas + Render/Railway)
4. Run full verification (`npm test`, seed check, lint/syntax check) before final handoff.

---

## 9. `.env` & `.env.example` Blueprint

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/job_application_portal
JWT_SECRET=replace_with_a_long_random_secret_key
JWT_EXPIRES_IN=7d
CORS_ORIGIN=*
MAX_FILE_SIZE_MB=5

# Cloudinary Configuration (replace with your Cloudinary dashboard keys)
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```
