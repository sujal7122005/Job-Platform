# Job Application Portal — RESTful API

A clean, modular **Node.js + Express.js** RESTful API that allows candidates to register and log in using JWT, upload resumes to **Cloudinary** via **Multer**, browse sample job listings, submit job applications, and track or withdraw their submitted applications.

---

## Tech Stack

- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) via `HttpOnly` browser cookie (`token`) + `Authorization: Bearer` fallback, password hashing with `bcryptjs`
- **File Uploads & Storage:** `multer` (`memoryStorage`) + `cloudinary` (`resource_type: 'raw'`)
- **Validation & Security:** `zod`, `helmet`, `cors` (`credentials: true`), `cookie-parser`, `express-rate-limit`, `morgan`, `dotenv`
- **Testing:** `jest` + `supertest`

---

## Project Structure

```text
job-application-portal/
├── .env.example
├── package.json
├── postman/
│   └── job-application-portal.postman_collection.json
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   ├── cloudinary.js
│   │   ├── db.js
│   │   ├── env.js
│   │   └── multer.js
│   ├── controllers/
│   │   ├── application.controller.js
│   │   ├── auth.controller.js
│   │   ├── job.controller.js
│   │   └── user.controller.js
│   ├── middlewares/
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js
│   │   ├── upload.middleware.js
│   │   └── validate.middleware.js
│   ├── models/
│   │   ├── Application.js
│   │   ├── Job.js
│   │   └── User.js
│   ├── routes/
│   │   ├── application.routes.js
│   │   ├── auth.routes.js
│   │   ├── index.js
│   │   ├── job.routes.js
│   │   └── user.routes.js
│   ├── seeds/
│   │   └── seedJobs.js
│   ├── services/
│   │   ├── application.service.js
│   │   ├── auth.service.js
│   │   ├── job.service.js
│   │   ├── storage.service.js
│   │   └── user.service.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── ApiResponse.js
│   │   ├── asyncHandler.js
│   │   └── authCookie.js
│   └── validators/
│       ├── application.validator.js
│       ├── auth.validator.js
│       ├── common.validator.js
│       └── job.validator.js
└── tests/
    ├── applications.test.js
    ├── auth.test.js
    └── jobs.test.js
```

---

## Setup & Installation

### 1. Prerequisites
- **Node.js** v18+ (LTS recommended)
- **MongoDB** (local MongoDB service or MongoDB Atlas connection string)
- **Cloudinary Account** (free tier works for PDF/DOC/DOCX raw uploads)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` (or edit the existing `.env` file) and replace the placeholder values with your MongoDB URI, JWT secret, and Cloudinary credentials:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/job_application_portal
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CORS_ORIGIN=*
MAX_FILE_SIZE_MB=5

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

### 4. Seed Sample Job Listings
Populate the database with 8 sample jobs (safe to run multiple times without creating duplicates):
```bash
npm run seed
```

### 5. Run the Server
```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

### 6. Run Tests
```bash
npm test
```

---

## API Endpoint Documentation

Base URL: `https://job-platform-xrgo.onrender.com/api/v1`

On `POST /auth/register` and `POST /auth/login`, the server automatically sets an **`HttpOnly` cookie named `token`** in the browser (and Postman cookie jar), so browser requests with `credentials: 'include'` do not need to pass an `Authorization` header manually. Non-browser API clients may also pass `Authorization: Bearer <your_jwt_token>` as a fallback.

---

### 1. Health Check
**`GET /health`**

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Job Application Portal API is healthy",
  "data": {
    "status": "ok",
    "database": "connected",
    "timestamp": "2026-12-05T10:30:00.000Z"
  }
}
```

---

### 2. Register Candidate
**`POST /auth/register`**

**Request JSON:**
```json
{
  "name": "Sujal Patel",
  "email": "sujal@example.com",
  "password": "Password123",
  "phone": "9876543210"
}
```

**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Candidate registered successfully",
  "data": {
    "user": {
      "_id": "6751a1b2c3d4e5f60718293a",
      "name": "Sujal Patel",
      "email": "sujal@example.com",
      "phone": "9876543210",
      "resume": null,
      "createdAt": "2026-12-05T10:31:00.000Z",
      "updatedAt": "2026-12-05T10:31:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### 3. Login Candidate
**`POST /auth/login`**

**Request JSON:**
```json
{
  "email": "sujal@example.com",
  "password": "Password123"
}
```

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "_id": "6751a1b2c3d4e5f60718293a",
      "name": "Sujal Patel",
      "email": "sujal@example.com",
      "phone": "9876543210",
      "resume": null
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### 4. Logout Candidate
**`POST /auth/logout`**

Clears the `token` `HttpOnly` cookie from the browser **and** increments `tokenVersion` on the user record so any previously issued JWTs (cookie or Bearer) are immediately invalidated server-side.

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Logged out successfully",
  "data": null
}
```

---

### 5. Get Current Candidate Profile
**`GET /auth/me`** *(Protected)*

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Candidate profile fetched successfully",
  "data": {
    "user": {
      "_id": "6751a1b2c3d4e5f60718293a",
      "name": "Sujal Patel",
      "email": "sujal@example.com",
      "phone": "9876543210",
      "resume": {
        "url": "https://res.cloudinary.com/demo/raw/upload/v1733/job-portal/resumes/uuid.pdf",
        "publicId": "job-portal/resumes/uuid.pdf",
        "originalName": "sujal-resume.pdf",
        "mimeType": "application/pdf",
        "size": 142810,
        "uploadedAt": "2026-12-05T10:32:00.000Z"
      }
    }
  }
}
```

---

### 6. Upload or Replace Resume
**`POST /users/resume`** *(Protected)*

- **Content-Type:** `multipart/form-data`
- **Field Name:** `resume`
- **Accepted Types:** `.pdf`, `.doc`, `.docx` (max `5 MB`)

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Resume uploaded successfully",
  "data": {
    "resume": {
      "url": "https://res.cloudinary.com/demo/raw/upload/v1733/job-portal/resumes/uuid.pdf",
      "publicId": "job-portal/resumes/uuid.pdf",
      "originalName": "sujal-resume.pdf",
      "mimeType": "application/pdf",
      "size": 142810,
      "uploadedAt": "2026-12-05T10:32:00.000Z"
    }
  }
}
```

---

### 7. Get Resume Metadata / Download
**`GET /users/resume`** *(Protected)*  
*(Pass `?download=true` to stream and download the resume file directly with `200 OK` and its original filename.)*

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Resume fetched successfully",
  "data": {
    "resume": {
      "url": "https://res.cloudinary.com/demo/raw/upload/v1733/job-portal/resumes/uuid.pdf",
      "publicId": "job-portal/resumes/uuid.pdf",
      "originalName": "sujal-resume.pdf",
      "mimeType": "application/pdf",
      "size": 142810,
      "uploadedAt": "2026-12-05T10:32:00.000Z"
    }
  }
}
```

---

### 8. List Job Listings
**`GET /jobs`** *(Public)*

Optional query parameters: `search`, `location`, `jobType` (`full-time` | `part-time` | `internship` | `contract` | `remote`), `page`, `limit`.

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Jobs fetched successfully",
  "data": {
    "jobs": [
      {
        "_id": "6751a200c3d4e5f60718294b",
        "title": "Node.js Developer Intern",
        "company": "Potenz Technology",
        "location": "Ahmedabad, India",
        "jobType": "internship",
        "salaryRange": "₹12,000 - ₹18,000 / month",
        "description": "Build RESTful APIs using Node.js, Express.js, and MongoDB.",
        "requirements": ["Node.js", "Express.js", "MongoDB", "REST APIs", "Git"],
        "isActive": true
      }
    ]
  },
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 8,
    "totalPages": 1
  }
}
```

---

### 9. Get Single Job
**`GET /jobs/:id`** *(Public)*

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Job fetched successfully",
  "data": {
    "job": {
      "_id": "6751a200c3d4e5f60718294b",
      "title": "Node.js Developer Intern",
      "company": "Potenz Technology",
      "location": "Ahmedabad, India",
      "jobType": "internship",
      "salaryRange": "₹12,000 - ₹18,000 / month",
      "description": "Build RESTful APIs using Node.js, Express.js, and MongoDB.",
      "requirements": ["Node.js", "Express.js", "MongoDB", "REST APIs", "Git"],
      "isActive": true
    }
  }
}
```

---

### 10. Apply for a Job
**`POST /applications`** *(Protected)*

Supports either:
- `application/json` (uses your already-uploaded profile resume), OR
- `multipart/form-data` (attach a `resume` file directly along with `jobId` and optional `coverLetter`).

**Request JSON:**
```json
{
  "jobId": "6751a200c3d4e5f60718294b",
  "coverLetter": "I have built REST APIs with Express, MongoDB, JWT, and Multer."
}
```

**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Application submitted successfully",
  "data": {
    "application": {
      "_id": "6751a300c3d4e5f60718295c",
      "candidate": "6751a1b2c3d4e5f60718293a",
      "job": {
        "_id": "6751a200c3d4e5f60718294b",
        "title": "Node.js Developer Intern",
        "company": "Potenz Technology",
        "location": "Ahmedabad, India",
        "jobType": "internship",
        "salaryRange": "₹12,000 - ₹18,000 / month",
        "isActive": true
      },
      "resume": {
        "url": "https://res.cloudinary.com/demo/raw/upload/v1733/job-portal/resumes/uuid.pdf",
        "publicId": "job-portal/resumes/uuid.pdf",
        "originalName": "sujal-resume.pdf",
        "mimeType": "application/pdf",
        "size": 142810
      },
      "coverLetter": "I have built REST APIs with Express, MongoDB, JWT, and Multer.",
      "status": "submitted",
      "createdAt": "2026-12-05T10:35:00.000Z"
    }
  }
}
```

---

### 11. View Submitted Applications
**`GET /applications`** *(Protected)*

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Applications fetched successfully",
  "data": {
    "applications": [
      {
        "_id": "6751a300c3d4e5f60718295c",
        "candidate": "6751a1b2c3d4e5f60718293a",
        "job": {
          "_id": "6751a200c3d4e5f60718294b",
          "title": "Node.js Developer Intern",
          "company": "Potenz Technology",
          "location": "Ahmedabad, India",
          "jobType": "internship"
        },
        "status": "submitted",
        "createdAt": "2026-12-05T10:35:00.000Z"
      }
    ]
  },
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

---

### 12. View Single Application & Withdraw Application
- **`GET /applications/:id`** *(Protected)* — Returns details of a single application belonging to the authenticated candidate.
- **`PATCH /applications/:id/withdraw`** *(Protected)* — Withdraws and removes the application record from MongoDB so it no longer appears in `GET /applications` (and allows re-applying later).

---

## Testing with Postman

1. Import `postman/job-application-portal.postman_collection.json` into Postman.
2. Run **Auth → Register Candidate** (or **Login Candidate**). The collection script automatically saves the JWT into `{{token}}`.
3. Run **Jobs → List Jobs** (automatically saves a sample `{{jobId}}`).
4. Run **Resume → Upload Resume** and select a PDF/DOC/DOCX file under the `resume` key.
5. Run **Applications → Apply for Job** and **Applications → List My Applications**.

---

## Deployment Guide (Render / Railway + MongoDB Atlas)

1. Create a free cluster on **MongoDB Atlas** and copy the connection URI.
2. Create a free **Cloudinary** account and copy your `Cloud Name`, `API Key`, and `API Secret`.
3. Push this repository to GitHub (`.env` is gitignored).
4. Create a new Web Service on **Render** or **Railway**:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/v1/health`
   - **Environment Variables:** Add all keys from `.env.example` (`MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NODE_ENV=production`).
5. Seed your production database once using `npm run seed` with the production `MONGODB_URI`.
