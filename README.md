# FamilyFinance — Family Financial Governance System

A production-grade private family finance management platform where multiple family members can track income, savings, expenses, approvals, and spending governance under one admin dashboard.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| UI | React 19 + Tailwind CSS 4 + shadcn/ui |
| State | Zustand + TanStack Query |
| Database | PostgreSQL 16 |
| ORM | Prisma 7 |
| Auth | Auth.js v5 (NextAuth) |
| Validation | Zod |
| Charts | Recharts |
| Container | Docker + Docker Compose |

## Features

- **Role-Based Access Control**: Admin, Earning Members, Family Members
- **Expense Management**: CRUD with categories, search, filtering, pagination
- **Income Tracking**: Record and track income by source
- **Approval Workflow**: Configurable thresholds, admin approval with rejection notes
- **Major Purchase Governance**: Justification required for purchases > ₹6,000
- **Analytics**: Monthly trends, category breakdowns, savings ratios, health score
- **Notifications**: In-app notifications for approvals, rejections, major purchases
- **Member Management**: Add/suspend members with role assignment
- **Audit Logs**: Complete activity trail
- **Dark/Light Mode**: System-aware theme switching
- **Mobile Responsive**: Full mobile support
- **Docker Ready**: Production Docker + Compose setup

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 16+ (or Docker)
- npm

### 1. Clone and Install

```bash
cd family-finance
npm install
```

### 2. Database Setup

**Option A: Docker (Recommended)**
```bash
docker compose up db -d
```

**Option B: Local PostgreSQL**
```bash
createdb familyfinance
```

### 3. Environment Variables

```bash
cp .env.example .env
# Edit .env with your database URL and secrets
```

### 4. Database Migration & Seed

```bash
npm run db:push        # Push schema to database
npm run db:seed        # Seed demo data
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@familyfinance.app | Admin@123 |
| Earning Member | priya@familyfinance.app | Admin@123 |
| Family Member | ananya@familyfinance.app | Admin@123 |

## Docker Deployment

```bash
# Build and run everything
docker compose up --build

# Access at http://localhost:3000
```

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (auth)/             # Login, Register
│   ├── (dashboard)/        # Protected dashboard pages
│   └── api/                # API routes
├── components/
│   ├── ui/                 # Base UI components (shadcn/ui)
│   ├── layout/             # Sidebar, Header
│   ├── dashboard/          # Dashboard-specific components
│   └── providers/          # Context providers
├── server/
│   ├── actions/            # Server Actions
│   └── db/                 # Prisma client
├── lib/
│   ├── validations/        # Zod schemas
│   ├── auth.ts             # Auth.js config
│   ├── utils.ts            # Utilities
│   └── constants.ts        # App constants
├── stores/                 # Zustand stores
├── types/                  # TypeScript types
├── config/                 # Navigation, site config
└── middleware.ts            # Auth middleware
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run db:push` | Push Prisma schema to DB |
| `npm run db:migrate` | Run migrations |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:reset` | Reset database |

## Security

- Prisma parameterized queries (SQL injection prevention)
- React auto-escaping + Next.js CSP (XSS prevention)
- HTTP-only session cookies (session hijacking prevention)
- Role-based middleware route protection
- Zod input validation on all server actions
- bcrypt password hashing (12 rounds)
- Audit logging for all mutations

## License

Private — All rights reserved.
