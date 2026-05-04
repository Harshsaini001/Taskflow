# ⚡ TaskFlow — Team Task Manager

A full-stack collaborative task management application with role-based access control, built with React, Node.js/Express, and MongoDB.

## 🔗 Live Demo
- **Frontend:** `https://taskflow-frontend.up.railway.app`
- **Backend API:** `https://taskflow-backend.up.railway.app/api`

---

## 🧱 Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React 18, React Router v6, Recharts |
| Backend    | Node.js, Express.js               |
| Database   | MongoDB (Mongoose ODM)            |
| Auth       | JWT (JSON Web Tokens)             |
| Deployment | Railway                           |

---

## ✨ Features

### Authentication
- Signup with name, email, password (bcrypt hashed)
- JWT-based login with 7-day expiry
- Protected routes on both frontend and backend

### Projects
- Create projects (creator becomes Admin)
- Invite members by email
- Remove members, change roles (Admin/Member)
- Color-coded projects with progress tracking

### Tasks
- Create tasks with: title, description, priority, due date, assignee
- Kanban board view (To Do / In Progress / Done)
- Role-based editing: Admins manage all, Members update status only
- Overdue detection

### Dashboard
- Total projects, tasks, completion rate
- Tasks by status (Pie chart)
- Tasks per member (Stacked bar chart)
- Overdue task alerts
- Recent task feed

### Role-Based Access Control
| Action                     | Admin | Member |
|----------------------------|-------|--------|
| Create/delete tasks        | ✅    | ❌     |
| Assign tasks               | ✅    | ❌     |
| Update task status         | ✅    | ✅ (own tasks) |
| Add/remove members         | ✅    | ❌     |
| Delete project             | ✅    | ❌     |
| View project & tasks       | ✅    | ✅     |

---

## 🚀 Local Development

### Prerequisites
- Node.js 18+
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/taskflow.git
cd taskflow
```

### 2. Setup Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm run dev
```

### 3. Setup Frontend
```bash
cd frontend
npm install
# Create .env
echo "REACT_APP_API_URL=http://localhost:5000/api" > .env
npm start
```

The app will be available at `http://localhost:3000`

---

## 🚂 Railway Deployment

### Prerequisites
- [Railway account](https://railway.app)
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) free cluster

### Step 1: Create MongoDB Atlas cluster
1. Go to [MongoDB Atlas](https://cloud.mongodb.com)
2. Create a free M0 cluster
3. Create a database user (remember username/password)
4. Whitelist `0.0.0.0/0` (all IPs) in Network Access
5. Get your connection string: `mongodb+srv://user:pass@cluster.mongodb.net/taskmanager`

### Step 2: Deploy Backend to Railway
1. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
2. Select your repo, choose the `backend` folder as root directory
3. Add environment variables:
   ```
   MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/taskmanager
   JWT_SECRET=your_random_secret_string_here_min_32_chars
   FRONTEND_URL=https://your-frontend.up.railway.app
   NODE_ENV=production
   PORT=5000
   ```
4. Deploy — Railway will auto-detect Node.js and run `node server.js`
5. Copy the generated backend URL (e.g. `https://taskflow-backend.up.railway.app`)

### Step 3: Deploy Frontend to Railway
1. New Service → GitHub repo → choose `frontend` folder
2. Add environment variable:
   ```
   REACT_APP_API_URL=https://your-backend.up.railway.app/api
   ```
3. Deploy — Railway builds with `npm run build` and serves with `serve`

### Step 4: Update CORS
Go back to your backend service → update `FRONTEND_URL` to match your actual frontend Railway URL.

---

## 📁 Project Structure

```
taskflow/
├── backend/
│   ├── models/
│   │   ├── User.js          # User schema with bcrypt
│   │   ├── Project.js       # Project with members & roles
│   │   └── Task.js          # Task with status/priority
│   ├── routes/
│   │   ├── auth.js          # Signup, login, profile
│   │   ├── projects.js      # CRUD + member management
│   │   ├── tasks.js         # CRUD with RBAC
│   │   └── dashboard.js     # Analytics endpoints
│   ├── middleware/
│   │   └── auth.js          # JWT verification
│   ├── server.js            # Express app entry point
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── context/
│   │   │   └── AuthContext.js   # Auth state & JWT
│   │   ├── pages/
│   │   │   ├── Login.js
│   │   │   ├── Signup.js
│   │   │   ├── Dashboard.js     # Overview + charts
│   │   │   ├── Projects.js      # Project list
│   │   │   └── ProjectDetail.js # Board + members + analytics
│   │   ├── components/
│   │   │   └── Layout.js        # Sidebar navigation
│   │   ├── utils/
│   │   │   └── api.js           # Axios instance + all API calls
│   │   └── styles.css           # Global design system
│   └── public/
└── README.md
```

---

## 🔌 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user (protected) |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | Get user's projects |
| POST | `/api/projects` | Create project (becomes Admin) |
| GET | `/api/projects/:id` | Get project details |
| PUT | `/api/projects/:id` | Update project (Admin) |
| DELETE | `/api/projects/:id` | Delete project (Admin) |
| POST | `/api/projects/:id/members` | Add member by email (Admin) |
| DELETE | `/api/projects/:id/members/:userId` | Remove member (Admin) |
| PUT | `/api/projects/:id/members/:userId/role` | Change role (Admin) |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks?project=:id` | Get project tasks |
| POST | `/api/tasks` | Create task (Admin) |
| GET | `/api/tasks/:id` | Get single task |
| PUT | `/api/tasks/:id` | Update task (Admin full, Member status only) |
| DELETE | `/api/tasks/:id` | Delete task (Admin) |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard` | User-wide statistics |
| GET | `/api/dashboard/project/:id` | Project-specific analytics |

---

## 🛡️ Security

- Passwords hashed with bcrypt (12 rounds)
- JWT with 7-day expiry stored in localStorage
- All API routes protected with JWT middleware
- RBAC enforced at the API level (not just frontend)
- Input validation with express-validator
- CORS configured for specific frontend origin

---

## 👤 Author
Built for the Full-Stack Coding Assignment.
