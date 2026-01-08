# Secure Online Proctored Coding Examination Platform

A full-stack web application for conducting secure, proctored coding exams with anti-cheat mechanisms, Docker-based code execution, and comprehensive admin controls.

## Features

### Student Features
- JWT-based authentication
- View available exams (only during active time window)
- Fullscreen enforcement during exams
- Real-time violation detection (tab switching, fullscreen exit)
- Monaco code editor with Python support
- Docker-isolated code execution
- Multiple submissions per problem (best score counts)
- Auto-submit after 2 violations

### Admin Features
- Separate admin authentication
- Create exams manually or via document upload
- Support for JSON, PDF, DOCX document parsing
- View all student results and scores
- Track violations across all exams
- Unlock exams for students (allow reattempts)
- Comprehensive dashboard with tabs

## Tech Stack

**Frontend:**
- React 19 with Vite
- Tailwind CSS
- Monaco Editor
- JWT authentication

**Backend:**
- Node.js with Express
- PostgreSQL database
- JWT tokens
- Docker for code execution
- Multer for file uploads
- PDF/DOCX parsing

## Prerequisites

Before setting up the project, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **PostgreSQL** (v14 or higher) - [Download](https://www.postgresql.org/download/)
- **Docker** (for code execution) - [Download](https://www.docker.com/get-started)
- **Git** - [Download](https://git-scm.com/)

### Verify Installations

```bash
node --version    # Should show v18.x or higher
npm --version     # Should show 9.x or higher
psql --version    # Should show PostgreSQL 14.x or higher
docker --version  # Should show Docker 20.x or higher
```

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd codingexam
```

### 2. Database Setup

#### Start PostgreSQL

**Windows:**
- Open Services → Start PostgreSQL service

**macOS:**
```bash
brew services start postgresql
```

**Linux:**
```bash
sudo systemctl start postgresql
```

#### Create Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE codingexam;

# Exit psql
\q
```

#### Initialize Database Schema

```bash
# Run the schema file
psql -U postgres -d codingexam -f backend/src/config/schema.sql
```

### 3. Backend Setup

#### Install Dependencies

```bash
cd backend
npm install
```

#### Create Environment File

Create a `.env` file in the `backend/` directory:

```bash
# backend/.env

DB_USER=postgres
DB_HOST=localhost
DB_NAME=codingexam
DB_PASSWORD=your_postgresql_password
DB_PORT=5432

JWT_SECRET=your_secret_key_here_change_this_in_production
PORT=5000
```

**Important:** Replace `your_postgresql_password` with your actual PostgreSQL password, and change `JWT_SECRET` to a secure random string.

#### Pull Docker Image for Code Execution

```bash
docker pull python:3.10-slim
```

#### Create Initial Admin User

```bash
# While in backend/ directory
node src/config/createAdmin.js
```

Follow the prompts to create your admin account. Example:
- Username: `admin`
- Password: `admin123` (use a strong password in production)

### 4. Frontend Setup

```bash
cd ../frontend
npm install
```

### 5. Start the Application

You'll need **two terminal windows**.

#### Terminal 1: Start Backend

```bash
cd backend
npm start
```

You should see:
```
Server running on http://localhost:5000
Database connected successfully
```

#### Terminal 2: Start Frontend

```bash
cd frontend
npm run dev
```

You should see:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### 6. Access the Application

Open your browser and navigate to:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000

## Testing the Setup

### 1. Test Admin Login

1. Go to http://localhost:5173
2. Click "Admin Login" button (bottom right)
3. Login with the admin credentials you created
4. You should see the Admin Dashboard with three tabs: Exams, Results, Violations

### 2. Create a Test Exam

**Option A: Manual Creation**
1. In Admin Dashboard, click "Create New Exam"
2. Fill in:
   - Title: "Test Exam"
   - Start Time: (current time)
   - End Time: (1 hour from now)
3. Click "Create Exam"

**Option B: Upload Document**
1. Click "Upload Document"
2. Upload a JSON file with exam structure (see example below)
3. Preview and confirm

**Example JSON for exam upload:**
```json
{
  "title": "Algorithm Test",
  "problems": [
    {
      "title": "Two Sum",
      "description": "Given an array of integers, return indices of two numbers that add up to a target.",
      "constraints": "1 <= nums.length <= 10^4",
      "testcases": [
        {
          "input": "[2,7,11,15]\n9",
          "expected_output": "[0,1]",
          "is_hidden": false
        },
        {
          "input": "[3,2,4]\n6",
          "expected_output": "[1,2]",
          "is_hidden": true
        }
      ]
    }
  ]
}
```

### 3. Register and Test Student Flow

1. Go back to Student Login (reload page or click browser back)
2. Register a new student:
   - College ID: `CS2021001`
   - Name: `Test Student`
   - Password: `password123`
3. Login with the same credentials
4. You should see the test exam you created
5. Click "Start Exam" - should force fullscreen
6. Navigate through problems and test code submission

### 4. Test Anti-Cheat

1. While in exam, press `ESC` to exit fullscreen
2. You should see "Violation 1/2" alert
3. Exit fullscreen again
4. Exam should auto-submit after 2nd violation

### 5. View Results as Admin

1. Logout and login as admin
2. Go to "Results" tab
3. Select the test exam
4. You should see the student's submission with score

## Project Structure

```
codingexam/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js              # PostgreSQL connection
│   │   │   ├── schema.sql         # Database schema
│   │   │   ├── jwt.js             # JWT utilities
│   │   │   ├── password.js        # Password hashing
│   │   │   └── createAdmin.js     # Admin creation script
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js  # JWT verification
│   │   │   └── adminMiddleware.js # Admin role check
│   │   ├── routes/
│   │   │   ├── studentRoutes.js   # Student auth
│   │   │   ├── adminRoutes.js     # Admin auth & management
│   │   │   ├── examRoutes.js      # Exam CRUD
│   │   │   ├── problemRoutes.js   # Problem CRUD
│   │   │   ├── testcaseRoutes.js  # Testcase CRUD
│   │   │   ├── studentExamRoutes.js # Student exam flow
│   │   │   └── submissionRoutes.js # Code submission
│   │   ├── utils/
│   │   │   ├── codeExecutor.js    # Docker code execution
│   │   │   ├── judge.js           # Testcase evaluation
│   │   │   └── documentParser.js  # Document parsing
│   │   └── index.js               # Express app
│   ├── temp/                      # Temporary files
│   ├── package.json
│   └── .env                       # Environment variables
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── admin/
│   │   │       ├── CreateExamModal.jsx
│   │   │       ├── UploadDocumentModal.jsx
│   │   │       └── UnlockExamModal.jsx
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   │   ├── AdminLogin.jsx
│   │   │   │   └── AdminDashboard.jsx
│   │   │   ├── StudentLogin.jsx
│   │   │   ├── StudentDashboard.jsx
│   │   │   ├── ExamSession.jsx
│   │   │   ├── ProblemList.jsx
│   │   │   └── ProblemDetail.jsx
│   │   ├── App.jsx                # Main routing
│   │   └── main.jsx               # Entry point
│   ├── package.json
│   └── index.html
│
└── README.md                      # This file
```

## API Endpoints

### Student Endpoints
- `POST /api/students/register` - Register new student
- `POST /api/students/login` - Student login
- `GET /api/student/exams` - Get available exams
- `GET /api/student/exams/:examId/problems` - Get exam problems
- `GET /api/student/problems/:problemId` - Get problem details
- `POST /api/student/exams/:examId/violations` - Record violation
- `POST /api/student/exams/:examId/submit` - Submit exam
- `POST /api/submissions` - Submit code for evaluation

### Admin Endpoints
- `POST /api/admin/login` - Admin login
- `GET /api/admin/exams` - Get all exams
- `GET /api/admin/exams/:examId/results` - Get exam results
- `GET /api/admin/violations` - Get all violations
- `POST /api/admin/unlock-exam` - Unlock exam for student
- `POST /api/admin/upload-exam` - Upload and parse document
- `POST /api/admin/create-exam-from-document` - Create exam from parsed data

## Troubleshooting

### Database Connection Error

**Error:** `connection refused` or `ECONNREFUSED`

**Solution:**
1. Check PostgreSQL is running: `pg_isready`
2. Verify credentials in `.env` file
3. Check PostgreSQL port (default 5432)

### Docker Code Execution Error

**Error:** `Cannot connect to Docker daemon`

**Solution:**
1. Start Docker Desktop
2. Verify Docker is running: `docker ps`
3. Pull Python image: `docker pull python:3.10-slim`

### Port Already in Use

**Error:** `Port 5000 (or 5173) already in use`

**Solution:**
- Backend: Change `PORT` in `.env`
- Frontend: Change port in `vite.config.js`

### Admin Creation Failed

**Error:** `Admin already exists`

**Solution:**
- Check database: `psql -U postgres -d codingexam -c "SELECT * FROM admins;"`
- Delete and recreate: `DELETE FROM admins WHERE username='admin';`

### CORS Errors

**Error:** `CORS policy blocked`

**Solution:**
- Check backend is running on port 5000
- Check frontend is running on port 5173
- CORS is configured in `backend/src/index.js`

## Security Considerations

### Development vs Production

**Current setup is for DEVELOPMENT ONLY.** For production:

1. **JWT Secret:** Use a strong, random secret (32+ characters)
2. **Database Password:** Use a complex password
3. **CORS:** Restrict to specific origins
4. **HTTPS:** Use SSL/TLS certificates
5. **Environment Variables:** Never commit `.env` to git
6. **Admin Credentials:** Use strong passwords
7. **Docker:** Review security policies for code execution
8. **Rate Limiting:** Add rate limiting to API endpoints

### Git Security

Add to `.gitignore`:
```
backend/.env
backend/temp/*
node_modules/
```

## Features Explained

### Anti-Cheat System

- **Fullscreen Enforcement:** Exam starts in fullscreen, any exit is a violation
- **Tab Switch Detection:** Switching tabs or windows triggers violation
- **Strict Policy:** 2 violations = automatic exam submission and lock
- **Backend Validation:** All violations recorded in database
- **No Grace Period:** Every violation counts immediately

### Scoring System

- Students can submit code multiple times per problem
- Final score per problem = **BEST (maximum) score** achieved
- Total exam score = sum of best scores for all problems
- Example: Problem 1 (attempts: 40, 60, 80) → counts as 80

### Exam Locking

- Exams lock automatically after submission (manual or auto)
- Locked exams cannot be accessed by student
- Admin can unlock with reason (logged in database)
- Prevents multiple attempts unless explicitly allowed

## License

This project is for educational purposes.

## Support

For issues or questions:
1. Check this README
2. Review code comments
3. Check browser console for errors
4. Check backend logs for API errors
