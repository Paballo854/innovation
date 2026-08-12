# Innovation Savings Association — React Web App

A full-featured savings association management system built with **React + Vite + Supabase + Tailwind CSS**.

---

## 🚀 Quick Setup (5 steps)

### Step 1 — Create a Supabase project
1. Go to [supabase.com](https://supabase.com) and sign up (free)
2. Click **"New Project"** and fill in your details
3. Wait ~2 minutes for it to provision

### Step 2 — Run the database schema
1. In your Supabase dashboard, go to **SQL Editor**
2. Click **"New query"**
3. Copy the entire contents of `supabase/schema.sql` and paste it in
4. Click **"Run"**

### Step 3 — Create an admin user
1. In Supabase dashboard, go to **Authentication > Users**
2. Click **"Invite user"** or **"Add user"**
3. Enter your email and a password
4. This is the login you'll use in the app

### Step 4 — Add your environment variables
1. In Supabase dashboard, go to **Project Settings > API**
2. Copy your **Project URL** and **anon public** key
3. In this project folder, create a `.env` file:

```bash
cp .env.example .env
```

4. Edit `.env` and paste your credentials:
```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### Step 5 — Install & run
```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and log in with the user you created.

---

## 🌐 Deploying to Vercel (free hosting)

1. Push this project to a GitHub repository
2. Go to [vercel.com](https://vercel.com) and sign in with GitHub
3. Click **"New Project"** → import your repo
4. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` → your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` → your Supabase anon key
5. Click **Deploy** — your app will be live in ~1 minute!

---

## 🌐 Deploying to Netlify (alternative)

1. Build the project: `npm run build`
2. Go to [netlify.com](https://netlify.com) and drag & drop the `dist/` folder
3. Go to **Site settings > Environment variables** and add the same two variables
4. Redeploy

---

## 📋 Features

| Module | What it does |
|--------|-------------|
| **Dashboard** | Overview stats, recent contributions & loans |
| **Members** | Add, edit, activate/deactivate members |
| **Contributions** | Record payments with automatic 5% late penalty detection |
| **Loans** | Issue loans (20% interest), record repayments (5% late penalty) |
| **Reports** | Monthly summary with PDF export |

## 💼 Business Rules

- **Loan interest**: 20% flat rate on principal, applied at loan creation
- **Late contribution penalty**: 5% of base amount if paid after 5th of the month
- **Late loan repayment penalty**: 5% of repayment if paid after the loan due date
- **Currency**: M (Maloti — LSL), Lesotho

---

## 🗂 Project Structure

```
src/
├── components/
│   ├── layout/Layout.jsx      ← Sidebar navigation
│   └── ui/
│       ├── Modal.jsx
│       ├── StatCard.jsx
│       └── EmptyState.jsx
├── context/
│   └── AuthContext.jsx        ← Supabase auth
├── lib/
│   ├── supabase.js            ← Supabase client
│   └── utils.js               ← Formatting & business logic
├── pages/
│   ├── Login.jsx
│   ├── Dashboard.jsx
│   ├── Members.jsx
│   ├── Contributions.jsx
│   ├── Loans.jsx
│   └── Reports.jsx
├── App.jsx                    ← Router
├── main.jsx                   ← Entry point
└── index.css                  ← Tailwind + global styles
supabase/
└── schema.sql                 ← Run this in Supabase SQL editor
```

---

*Innovation Savings Association Management System — v1.0*
*Built with React 18 · Vite · Supabase · Tailwind CSS · jsPDF*
