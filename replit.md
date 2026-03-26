# ShopBill — Billing App for Shop Owners

## Overview

pnpm workspace monorepo using TypeScript. Complete billing application for shop owners with an Expo React Native mobile app and an Express + PostgreSQL backend API.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Mobile**: Expo SDK 54, React Native, Expo Router (file-based)
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Auth**: JWT tokens (30-day expiry) stored in AsyncStorage

## Design

- Primary color: `#00C853` (Green)
- Font: Inter (400, 500, 600, 700)
- Currency: Indian Rupees (₹)
- Light + dark theme support with system auto-detection
- QR codes auto-generated server-side: `PROD-{timestamp}-{random}` format

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port 8080)
│   └── shopbill/           # Expo React Native mobile app
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Mobile App (`artifacts/shopbill`)

### Screens
- `app/index.tsx` — Root redirect (→ auth or tabs)
- `app/(auth)/login.tsx` — Login screen
- `app/(auth)/register.tsx` — Register screen
- `app/(tabs)/index.tsx` — Dashboard (today's revenue, bills, top products, recent bills)
- `app/(tabs)/products.tsx` — Product list with search, add-to-cart, edit, delete
- `app/(tabs)/history.tsx` — Billing history with date filter
- `app/(tabs)/settings.tsx` — Theme toggle, account info, logout
- `app/scanner.tsx` — QR code scanner using CameraView
- `app/cart.tsx` — Cart with quantity controls, checkout
- `app/add-product.tsx` — Add new product form
- `app/edit-product.tsx` — Edit existing product
- `app/invoice/[id].tsx` — Invoice detail view

### Contexts
- `context/AuthContext.tsx` — JWT auth, user state, AsyncStorage
- `context/CartContext.tsx` — In-memory cart, add/remove/update
- `context/ThemeContext.tsx` — Light/dark/system theme

### Constants
- `constants/colors.ts` — Light + dark color palette

### Environment
- `EXPO_PUBLIC_DOMAIN` — Set to `$REPLIT_DEV_DOMAIN` for API base URL

## API Server (`artifacts/api-server`)

### Routes
- `GET /api/healthz` — Health check
- `POST /api/auth/register` — Register new shop owner
- `POST /api/auth/login` — Login, returns JWT
- `GET /api/auth/me` — Get current user
- `GET /api/products` — List products (auth required, supports `?search=`)
- `POST /api/products` — Create product (QR auto-generated)
- `GET /api/products/:id` — Get product
- `PUT /api/products/:id` — Update product
- `DELETE /api/products/:id` — Delete product
- `GET /api/products/qr/:qrCode` — Lookup product by QR code
- `POST /api/billing` — Create bill
- `GET /api/billing` — Billing history
- `GET /api/billing/:id` — Get bill detail
- `GET /api/dashboard` — Dashboard stats

### Database Tables
- `users` — Shop owners (id, name, email, passwordHash, shopName)
- `products` — Products (id, userId, name, price, category, stock, qrCode)
- `bills` — Bills (id, userId, billNumber, customerName, totalAmount, createdAt)
- `bill_items` — Bill line items (id, billId, productId, productName, price, quantity, subtotal)

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — `pnpm run typecheck`
- **`emitDeclarationOnly`** — only emit `.d.ts` files during typecheck
- Run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Push DB schema: `pnpm --filter @workspace/db run push`
