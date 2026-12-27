# CollabBoard

A full-stack Trello-style collaborative task management app built with **React**, **Node.js**, **Express**, and **MongoDB**, featuring drag-and-drop workflows (`@dnd-kit`), server-enforced **Role-Based Access Control (RBAC)**, and an **AI Summary Dashboard** powered by Google Gemini.

## Features
- **Authentication:** JWT-based signup/login with `bcryptjs` password hashing and protected routes.
- **Boards, Lists & Cards:** Full CRUD persisted in MongoDB Atlas.
- **Drag-and-Drop:** Reorder cards within and across lists with persistent positions (`@dnd-kit`).
- **RBAC (Owner / Member / Viewer):** Enforced on both backend middleware and frontend UI.
  - **Owner:** Full control including board/list deletion and member management.
  - **Member:** Create/edit/delete/move cards and create/rename lists.
  - **Viewer:** Read-only access.
- **AI Summary Dashboard (Gemini):** Generate structured board insights—progress overview, potential bottlenecks, and actionable next steps—in a modal with one-click regeneration using the Google Gemini API (`@google/genai`). Accessible to Owners, Members, and Viewers.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios, `@dnd-kit`, `lucide-react`
- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT, `bcryptjs`, Helmet, CORS
- **AI Integration:** Google Gemini API (`@google/genai`, `gemini-3.5-flash-lite`)

## Local Setup
1. **Clone the repo:**
   ```bash
   git clone [https://github.com/EngShreeya/CollabBoard.git](https://github.com/EngShreeya/CollabBoard.git)
   cd CollabBoard
   ```
2. **Backend:**
   ```bash
   cd server
   npm install
   cp .env.example .env   # Fill MONGO_URI, JWT_SECRET, JWT_EXPIRES_IN, CLIENT_URL, GEMINI_API_KEY, GEMINI_MODEL
   npm run dev
   ```
3. **Frontend:**
   ```bash
   cd ../client
   npm install
   # Create .env with VITE_API_URL=http://localhost:5000/api
   npm run dev
   ```

## API Highlights
- `POST /api/auth/register` | `POST /api/auth/login` | `GET /api/auth/me`
- `GET/POST /api/boards` | `GET/PATCH/DELETE /api/boards/:boardId`
- `POST /api/boards/:boardId/ai-summary` (Owner, Member, Viewer)
- `GET/POST /api/boards/:boardId/members` | `DELETE /api/boards/:boardId/members/:memberId`
- `POST/PATCH/DELETE /api/boards/:boardId/lists/:listId`
- `POST/PATCH/DELETE /api/boards/:boardId/cards/:cardId` | `PATCH /api/boards/:boardId/cards/:cardId/move`

## Live Demo
- Frontend: https://collab-board-five-green.vercel.app
- Backend Health Check: https://collabboard-6c0n.onrender.com/api/health
