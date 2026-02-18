# Rainier BNB - Bookkeeping Web App

## Overview

Rainier BNB is a multi-user bookkeeping web application for a bed-and-breakfast business. It tracks income (room bookings), expenses (with receipt uploads), exchange rates (USD/CRC), and opening balances across multiple payment methods. The app supports two user roles (ADMIN and STAFF) with role-based access control, and provides a dashboard with financial summaries, charts, and CSV export. The UI is bilingual, supporting Spanish (ES) and Simplified Chinese (ZH).

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript (no SSR/RSC — pure client-side SPA)
- **Routing**: Wouter (lightweight client-side router)
- **State Management**: TanStack React Query for server state; React context for auth
- **UI Components**: shadcn/ui (new-york style) built on Radix UI primitives with Tailwind CSS
- **Charts**: Recharts (bar charts, pie charts for financial data)
- **Forms**: React Hook Form with Zod resolvers for validation
- **Build Tool**: Vite with React plugin
- **Styling**: Tailwind CSS with CSS variables for theming, custom fonts (DM Sans body, Playfair Display headings)
- **i18n**: Custom key-based translation system using JSON dictionaries (`client/src/lib/i18n.ts`) for Spanish and Chinese

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript, executed via tsx in development
- **API Pattern**: RESTful JSON API under `/api/*` prefix
- **Authentication**: Express sessions stored in PostgreSQL via `connect-pg-simple`; bcryptjs for password hashing
- **Authorization**: Middleware-based role checks (`requireAuth`, `requireAdmin`) on routes
- **File Uploads**: Multer with disk storage in `uploads/` directory for expense receipts (10MB limit)
- **Build**: esbuild for server bundling, Vite for client bundling; production output in `dist/`

### Shared Code (`shared/`)
- **Schema** (`shared/schema.ts`): Drizzle ORM table definitions for PostgreSQL — `users`, `income`, `expenses`, `exchangeRates`, `openingBalances`. Insert schemas generated via `drizzle-zod`.
- **Routes** (`shared/routes.ts`): Typed API contract with Zod schemas for request/response validation, shared between client and server.

### Database
- **Database**: PostgreSQL (required, provisioned via `DATABASE_URL` environment variable)
- **ORM**: Drizzle ORM with `drizzle-orm/node-postgres` driver
- **Migrations**: Drizzle Kit with `drizzle-kit push` for schema synchronization; migration files output to `./migrations`
- **Session Store**: `connect-pg-simple` stores sessions in PostgreSQL
- **Connection**: `pg.Pool` configured from `DATABASE_URL`

### Key Design Decisions
1. **Monorepo structure** — Client (`client/`), server (`server/`), and shared code (`shared/`) in one repo with path aliases (`@/`, `@shared/`)
2. **Shared Zod schemas** — API contracts defined once in `shared/routes.ts`, used for both server validation and client-side type safety
3. **Role-based access** — ADMIN can do everything (CRUD all entities, manage users); STAFF can create/edit income & expenses, view dashboard, upload receipts, but cannot delete records or manage system settings
4. **Dual currency support** — USD and CRC with daily exchange rates; dashboard computes USD-equivalent totals
5. **Soft i18n** — ADMIN defaults to Chinese, STAFF defaults to Spanish; language preference stored per user in DB

### Data Model Summary
- **users**: id, username, password (hashed), role (ADMIN/STAFF), isActive, language (es/zh)
- **income**: id, date, roomNumber, channel, nights, amount, currency, paymentMethod, note, createdBy, updatedBy
- **expenses**: id, date, category, vendor, description, amount, currency, paymentMethod, receiptImage, note, createdBy, updatedBy
- **exchangeRates**: id, date (unique), crcPerUsd
- **openingBalances**: id, asOfDate, paymentMethod, currency, amount

## External Dependencies

- **PostgreSQL**: Primary database (must be provisioned; connection via `DATABASE_URL` env var)
- **shadcn/ui + Radix UI**: Full component library (accordion, dialog, dropdown, tabs, toast, tooltip, etc.)
- **Recharts**: Financial data visualization
- **Multer**: Server-side file upload handling for receipt images
- **bcryptjs**: Password hashing
- **connect-pg-simple**: PostgreSQL-backed session storage
- **express-session**: Session management middleware
- **drizzle-orm / drizzle-kit**: Database ORM and migration tooling
- **date-fns**: Date formatting and manipulation
- **react-day-picker**: Calendar date picker component
- **Zod**: Schema validation (shared between client and server)
- **TanStack React Query**: Async server state management
- **Replit plugins**: `@replit/vite-plugin-runtime-error-modal`, `@replit/vite-plugin-cartographer`, `@replit/vite-plugin-dev-banner` (dev-only)