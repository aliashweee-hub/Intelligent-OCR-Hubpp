# نظام إدارة المتجر الذكي - Smart Grocery Store Management System

## Overview

A comprehensive, AI-powered Arabic grocery store management system with full RTL support, dark mode, and professional accounting features.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Frontend**: React + Vite + Tailwind CSS
- **Charts**: Recharts
- **Animations**: Framer Motion
- **State**: Zustand (POS cart)
- **AI**: Gemini API (configurable)

## Structure

```text
artifacts/
├── api-server/         # Express API server (backend)
└── grocery-store/      # React+Vite frontend (Arabic RTL)
lib/
├── api-spec/           # OpenAPI spec + Orval codegen
├── api-client-react/   # Generated React Query hooks
├── api-zod/            # Generated Zod schemas
└── db/                 # Drizzle ORM schema + DB connection
```

## Features

### 1. Dashboard (لوحة التحكم)
- KPI cards: daily sales, monthly profit, low stock alerts, pending receivables
- Sales & profit area chart (last 30 days)
- Top selling products list

### 2. POS System (نقطة البيع)
- Product grid with barcode scanning input
- Real-time cart management with Zustand
- Customer selection, discount, payment methods (cash/card/credit)
- Automatic stock deduction on sale

### 3. Inventory (المخزون)
- Full product CRUD with categories
- Barcode support
- Low stock filtering
- Cost/sell price management

### 4. Customers (العملاء)
- Customer ledger with debt tracking (balance)
- Payment recording to reduce debt

### 5. Suppliers (الموردون)
- Supplier management with balance tracking

### 6. Purchases (المشتريات)
- Purchase invoices linked to suppliers
- Automatic stock increase on purchase

### 7. Expenses (المصروفات)
- Expense tracking by category

### 8. General Ledger / Reports (دفتر الأستاذ)
- Professional accounting ledger with debit/credit/balance
- Sales chart and analytics

### 9. AI Assistant (المساعد الذكي)
- Arabic AI chat (Gemini API)
- Voice input via Web Speech API
- Business insights and analysis

### 10. Settings (الإعدادات)
- Store configuration, tax rate, currency
- Voice assistant toggle

## Environment Variables

- `DATABASE_URL` - PostgreSQL connection (auto-provisioned)
- `GEMINI_API_KEY` - Optional: enables full AI assistant

## Running

```bash
# API server (port 8080)
pnpm --filter @workspace/api-server run dev

# Frontend (port 22204)
pnpm --filter @workspace/grocery-store run dev
```
