# Ascend // Team Task Manager (Full-Stack)

Ascend is a high-fidelity, premium Single-Page Application (SPA) designed for modern engineering and product teams. It features robust user authentication, multi-project workspaces, kanban status boards, collaborative team invitations, and an interactive analytics dashboard.

The application enforces a strict **Role-Based Access Control (RBAC)** architecture to govern workspace updates securely.

---

## 🚀 Key Features

1. **Secure JWT Authentication**: Sign up and login flows using token-based OAuth2 with secure bcrypt password hashing.
2. **Project & Team Workspaces**: Create independent project workspaces. Invite other users by email and assign them permissions.
3. **Role-Based Access Control (Admin/Member)**:
   - **Admins** (Project Owners & designates) have full authority: create, edit, delete, and assign tasks, manage project settings, and add/remove team members.
   - **Members** have execution access: view tasks, and **only** modify the `status` of tasks (To Do, In Progress, Completed). Members cannot edit task titles, descriptions, due dates, assignees, or modify project scopes.
4. **Interactive Dashboard**:
   - Live metrics summary counters (Total, In Progress, Completed, Overdue).
   - High-fidelity **circular SVG completion ratio chart** showing progress breakdown.
   - **Attention Required** task queue highlight.
5. **Fluid Glassmorphic UI**: High-end modern styling featuring backdrop blurs, glowing priority indicators, smooth animations, and tactile card controls.

---

## 🛠️ Technology Stack

- **Backend REST API**: Python **FastAPI** — high performance, rapid request handling, and robust Pydantic data validation schemas.
- **ORM & Database**: **SQLAlchemy** — connected to a local SQLite database for development, and automatically upgrading to a production **PostgreSQL** database on Railway.
- **Frontend SPA**: **HTML5, CSS3, ES6 Vanilla JS** — served directly by the FastAPI server to bypass CORS issues entirely and execute under a single container port. Utilizes **Lucide Icons** for a sleek, premium product aesthetic.

---

## 💻 Local Setup & Execution

Since the app has a unified structure, you can boot the entire full-stack application (both API and SPA frontend) in a single command.

### Prerequisites
- Python 3.11+
- Git

### Installation Steps

1. **Clone or Navigate to the Directory**:
   ```bash
   cd C:\Users\USER\.gemini\antigravity\scratch\team-task-manager
   ```

2. **Activate the Virtual Environment**:
   - **Windows (PowerShell)**:
     ```powershell
     .\backend\.venv\Scripts\Activate.ps1
     ```
   - **Windows (Command Prompt)**:
     ```cmd
     .\backend\.venv\Scripts\activate.bat
     ```

3. **Install Requirements**:
   *(If not already completed, install packages)*
   ```bash
   pip install -r backend/requirements.txt
   ```

4. **Launch the Application**:
   Start the FastAPI development server using uvicorn:
   ```bash
   python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
   ```

5. **Open in Browser**:
   Open **[http://127.0.0.1:8000](http://127.0.0.1:8000)** in your browser. The API interactive Swagger documentation is available at **[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)**.

---

## 🌐 Production Railway Deployment

Ascend is pre-configured for instant **Railway** container deployment using the root `Dockerfile` and dynamic environment mappings.

### Steps to Deploy on Railway

1. **Create a GitHub Repository**:
   - Initialize a local git repository in `team-task-manager/`.
   - Commit all files.
   - Push to your GitHub account.

2. **Sign In to Railway**:
   - Go to [railway.app](https://railway.app) and sign in.

3. **Deploy from GitHub**:
   - Click **New Project** -> **Deploy from GitHub repository**.
   - Select your pushed `team-task-manager` repository.

4. **Add PostgreSQL Database**:
   - In your Railway project dashboard, click **New** -> **Database** -> **Add PostgreSQL**.
   - Railway will automatically provision a production database.

5. **Link DB Environment Variables**:
   - Click on your FastAPI service in Railway -> Go to the **Variables** tab.
   - Click **New Variable** -> Select **Reference Variable** -> Add `DATABASE_URL` pointing to your PostgreSQL database's connection string.
   - FastAPI will automatically detect `DATABASE_URL`, translate `postgres://` to `postgresql://`, auto-generate your tables, and handle production database connections.

6. **Set Start Command (if needed)**:
   - Railway will automatically detect the `backend/Dockerfile` and build a Docker container.
   - Once completed, your web app will be live with a secure public URL!

---

## 🔒 API Specifications (`/api/v1`)

### Authentication (`/auth`)
- `POST /auth/signup`: Registers a new profile.
- `POST /auth/login`: Form-encoded token login. Returns JWT access token.
- `GET /auth/me`: Fetches profile information for the authenticated user.

### Projects (`/projects`)
- `GET /projects/`: Retrieves projects that the user belongs to.
- `POST /projects/`: Creates a project. Owner automatically becomes `Admin`.
- `GET /projects/{project_id}`: Retrieves comprehensive details (including members).
- `DELETE /projects/{project_id}`: Deletes a project (Owner-only).
- `POST /projects/{project_id}/members`: Invites/adds a member by email with role Admin/Member (Admin-only).
- `DELETE /projects/{project_id}/members/{user_id}`: Removes a member (Admin-only).

### Tasks
- `GET /projects/{project_id}/tasks`: Lists all tasks in a project (Project member-only).
- `POST /projects/{project_id}/tasks`: Creates a task (Project Admin-only).
- `PUT /tasks/{task_id}`: Updates a task. (Admins can edit all fields; Members can only edit the `status` field).
- `DELETE /tasks/{task_id}`: Deletes a task (Project Admin-only).
