# FinWise AI — Personal Finance Manager

FinWise AI is a full-stack personal finance management application powered by **React**, **Express.js**, **MySQL**, and **Google Gemini AI**.

## Project Structure

```text
AI-FINANCE-TRACKER/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── shared/
│   │   ├── types/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── backend/
│   ├── config/
│   │   └── db.ts
│   ├── controllers/
│   │   ├── aiController.ts
│   │   ├── authController.ts
│   │   └── financeController.ts
│   ├── middleware/
│   │   └── auth.ts
│   ├── models/
│   │   └── queries.ts
│   ├── routes/
│   │   ├── aiRoutes.ts
│   │   ├── authRoutes.ts
│   │   └── financeRoutes.ts
│   ├── services/
│   │   ├── financeStats.ts
│   │   └── geminiService.ts
│   ├── shared/
│   │   └── financeConstants.ts
│   ├── .env.example
│   ├── app.ts
│   ├── package.json
│   ├── server.ts
│   └── tsconfig.json
├── database/
│   └── schema.sql
└── README.md
```

## Setup & Running Locally

### 1. Database Setup (MySQL Workbench)
1. Open **MySQL Workbench** and connect to your local MySQL server.
2. Open `database/schema.sql` and execute the entire script.
3. Verify that the `finwise_ai` database and all 7 tables (`users`, `categories`, `transactions`, `budgets`, `savings_goals`, `ai_insights`, `chat_history`) are created.

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MySQL password, JWT_SECRET, and GEMINI_API_KEY
npm run dev
```
The backend API runs on `http://localhost:5000`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The frontend runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.
