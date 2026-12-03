# St. Patrick Model Primary School Management System

A web-based school management system developed to simplify and improve the administration of St. Patrick Model Primary School.

The system provides a centralised platform for managing students, teachers, classes, attendance, academic results and school administration.

It is designed to be responsive, user-friendly and accessible across desktop and mobile devices.

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [Application Architecture](#application-architecture)
- [Academic Results Workflow](#academic-results-workflow)
- [Security](#security)
- [Deployment](#deployment)
- [Future Improvements](#future-improvements)

## Project Overview

St. Patrick Model Primary School Management System is designed to digitise the school's administrative and academic processes.

It replaces manual record management with a centralised application through which authorised staff can manage school information and academic activities.

The system supports:

- Student management.
- Teacher management.
- Class and subject management.
- Attendance tracking.
- Academic result management.
- Report card generation.
- Student promotion and graduation.
- Role-based access control.

**Important:** St. Patrick Model Primary School is a government-funded school. The application does not include school fees, tuition payments or fee-balance management.

## Key Features

### 1. Student Management
- Register and manage student records.
- Generate and manage student admission numbers.
- Assign students to classes and arms.
- Update student information.
- View student academic records.

### 2. Teacher Management
- Register and manage teachers.
- Assign teachers to classes and subjects.
- Manage teacher status.
- Support teacher authentication and access control.

### 3. Class and Subject Management
- Create and manage classes and arms.
- Organise classes from ECC to Primary 6.
- Create and manage subjects.
- Assign subjects to classes.
- Assign teachers to class subjects.

### 4. Attendance Management
- Record daily student attendance.
- Support present, absent and late attendance statuses.
- View attendance records.
- Maintain attendance audit records.

### 5. Academic Results Management
- Allow teachers to upload student results for assigned subjects.
- Support continuous assessment and examination scores.
- Allow teachers to update submitted and rejected results.
- Support result submission and resubmission.
- Provide administrative result management.
- Support result publication.
- Restrict student result visibility according to publication status.

**Scoring structure:**
- Continuous Assessment (CA): 40 marks.
- Examination: 60 marks.
- Total: 100 marks.

Students can offer multiple subjects without a fixed six-subject restriction.

### 6. Report Cards
- Generate student report cards.
- Display academic performance.
- Provide access to published results.
- Support result review and publication processes.

### 7. Student Promotion and Graduation
- Promote students to their next academic class.
- Support class-wide promotion.
- Manage graduation records.

### 8. Authentication and Authorisation
- Separate administrator, teacher and student access.
- Secure cookie-based authentication for staff.
- Role-based access restrictions.
- Protected application routes.

## Technology Stack

### Frontend
- React.js
- Redux Toolkit
- React Router
- Axios
- CSS
- Vite

### Backend
- Node.js
- Express.js
- PostgreSQL
- `pg` PostgreSQL driver
- JSON Web Tokens (where applicable)
- HTTP error handling

### Database
- PostgreSQL
- Neon PostgreSQL for hosted database infrastructure

### Development and Deployment
- Git
- GitHub
- GitHub Actions
- Render (planned backend hosting)
- Vercel (planned frontend hosting)

## Project Structure

The project uses a separate frontend and backend architecture.

```text
st-patrick-school-system/
│
├── backend/
│   ├── src/
│   │   ├── controller/
│   │   ├── db/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
│   │
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
│
├── st-patrick-school-frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── redux/
│   │   ├── services/
│   │   └── ...
│   │
│   ├── public/
│   ├── package.json
│   └── package-lock.json
│
├── .github/
│   └── workflows/
│
├── .gitignore
└── README.md
```

*The directory structure above is a guide; update it to reflect the actual folders in the repository.*

## Getting Started

### Prerequisites

Install the following before running the project:

- Node.js (version 24 or the version configured by the project).
- npm.
- PostgreSQL database or an existing Neon PostgreSQL database.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/st-patrick-school-system.git

cd st-patrick-school-system
```

Replace `YOUR_USERNAME` with the GitHub account that owns the repository.

### 2. Backend Setup

Navigate into the backend:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the backend directory and configure the required environment variables.

### 3. Frontend Setup

Open another terminal and navigate to the frontend:

```bash
cd st-patrick-school-frontend
```

Install dependencies:

```bash
npm install
```

Create the frontend environment file and configure the API URL.

## Environment Variables

### Backend

Example configuration:

```env
PORT=5000
NODE_ENV=development

DATABASE_URL=your_postgresql_connection_string

JWT_SECRET=your_jwt_secret

FRONTEND_URL=http://localhost:5173
```

Add any other environment variables required by the existing backend configuration.

### Frontend

Create a `.env` file inside `st-patrick-school-frontend`:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

For production, replace the URL with the deployed backend API URL.

**Security:** Never commit `.env` files, database passwords, authentication secrets or private deployment credentials to GitHub.

## Running the Application

### Start the Backend

From the backend directory:

```bash
npm run dev
```

If the project does not have a development script, use the script configured in its `package.json`.

The backend API runs locally on:

```text
http://localhost:5000
```

### Start the Frontend

From the frontend directory:

```bash
npm run dev
```

Vite typically serves the frontend at:

```text
http://localhost:5173
```

The frontend communicates with the backend through the configured API base URL.

## Application Architecture

The application follows a layered backend architecture.

### Backend Request Flow

```text
Client Request
      |
      v
    Routes
      |
      v
 Authentication / Middleware
      |
      v
  Controllers
      |
      v
   Services
      |
      v
    Models
      |
      v
 PostgreSQL Database
```

### Frontend Data Flow

```text
React Components
       |
       v
 Redux Toolkit
       |
       v
 API Services
       |
       v
 Axios
       |
       v
 Backend API
```

This separation helps maintain a structured, maintainable and scalable application.

## Academic Results Workflow

The academic results module supports a controlled result-submission process.

1. Teachers access their assigned classes and subjects.
2. Teachers upload student CA and examination scores.
3. Results are saved and submitted through the existing submission workflow.
4. Teachers can correct their own submitted or rejected results.
5. Corrected results can be resubmitted.
6. Administrators manage the existing review and publication processes.
7. Students access results when they have been published.

The system maintains the distinction between draft, submitted, rejected, approved and published results.

## Security

Security considerations include:

- Authentication for protected application areas.
- Role-based authorisation.
- Secure cookie configuration.
- Backend validation of incoming requests.
- Protected database credentials.
- Controlled access to student academic information.
- Restriction of teachers to their assigned subjects when uploading or editing results.

Production deployments should use HTTPS and secure environment-variable management.

## Deployment

The planned production infrastructure is:

| Component | Platform |
|---|---|
| Source code | GitHub |
| CI/CD automation | GitHub Actions |
| Frontend | Vercel |
| Backend | Render |
| PostgreSQL database | Neon |

The intended deployment process:

1. Push code changes to GitHub.
2. GitHub Actions runs automated checks.
3. The frontend production build is generated.
4. Backend checks and tests are executed.
5. Successful changes are deployed to the hosting platforms.
6. The deployed backend connects to Neon PostgreSQL.

Production deployment must use securely configured environment variables and controlled database migrations.

## Future Improvements

Potential improvements include:

- Automated CI/CD deployment.
- Automated backend and frontend testing.
- Improved reporting and analytics.
- Enhanced attendance reporting.
- Production monitoring and logging.
- Database migration automation.
- Backup and recovery procedures.
- Further improvements to student and staff dashboards.

## Project Status

The core school management application has been developed. GitHub integration, production hosting and automated CI/CD deployment are the next planned stages.

---

**St. Patrick Model Primary School Management System**

Developed to support efficient school administration and academic management.