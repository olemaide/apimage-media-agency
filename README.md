# Agency Video Platform (White-Label Template)

A white-label portfolio and client platform for media agencies specializing in
product photography, product videos, and advertising creatives. It pairs a
public marketing site with a private client dashboard for ordering work,
tracking project status, downloading deliverables, and requesting revisions —
plus an admin area for managing orders end to end.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, React 19) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| UI Components | shadcn/ui + Radix / Base UI |
| Animation / 3D | Motion, GSAP, Three.js (`@react-three/fiber` + `drei`), OGL |
| Backend / Auth / DB / Storage | Appwrite |
| Payments | Digistore24 |

## Features

- **Landing page** — Cinematic one-pager with hero, services, portfolio, and contact sections.
- **Legal pages** — Terms, Privacy, and Imprint.
- **Authentication** — Email/password auth via Appwrite, with signup, login, email verification, and password reset (forgot / reset) flows.
- **Client dashboard** — Submit new project briefs, view active/completed projects, download deliverables, and request revisions.
- **Admin area** — Manage orders, deliver files, message clients, handle revisions, refunds, and invoice resends.
- **Payments** — Checkout and invoicing through Digistore24, including a webhook handler.

## Project Structure

```
app/
├── page.tsx                 # Landing page
├── login, signup, verify    # Auth flows
├── forgot-password,
│   reset-password
├── terms, privacy, imprint  # Legal pages
├── dashboard/               # Client dashboard
│   ├── new-project/
│   └── projects/[id]/
├── admin/                   # Admin order management
│   └── orders/[id]/
└── api/                     # Route handlers
    ├── admin/               # deliver, message, refund, revision, resend-invoice
    ├── checkout/            # Digistore24 checkout
    ├── invoice/
    ├── file-token/          # Signed file access tokens
    ├── revisions/
    └── submissions/
components/                  # UI, landing, modals, sidebars, forms
lib/
├── appwrite.ts              # Client-side Appwrite SDK
├── appwrite-server.ts       # Server-side Appwrite (admin) SDK
├── digistore.ts             # Digistore24 helpers
└── utils.ts
functions/
└── digistore24-webhook/     # Appwrite function: payment webhook
scripts/                     # Appwrite schema setup & migrations
```

## Getting Started

### Prerequisites

- Node.js 20+
- An [Appwrite](https://appwrite.io) project (database, storage, auth, team)
- A Digistore24 account (for payments)

### Install

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the project root:

```bash
# Appwrite (public)
NEXT_PUBLIC_APPWRITE_ENDPOINT=https://<region>.cloud.appwrite.io/v1
NEXT_PUBLIC_APPWRITE_PROJECT_ID=
NEXT_PUBLIC_APPWRITE_ADMINS_TEAM_ID=
NEXT_PUBLIC_APPWRITE_DATABASE_ID=
NEXT_PUBLIC_APPWRITE_SUBMISSIONS_COLLECTION_ID=
NEXT_PUBLIC_APPWRITE_ORDERS_COLLECTION_ID=
NEXT_PUBLIC_APPWRITE_MESSAGES_COLLECTION_ID=
NEXT_PUBLIC_APPWRITE_DELIVERABLES_COLLECTION_ID=
NEXT_PUBLIC_APPWRITE_REVISIONS_COLLECTION_ID=
NEXT_PUBLIC_APPWRITE_CUSTOMER_ASSETS_BUCKET_ID=
NEXT_PUBLIC_APPWRITE_DELIVERABLES_BUCKET_ID=

# Appwrite (server-only)
APPWRITE_API_KEY=
APPWRITE_ADMINS_TEAM_ID=
APPWRITE_DATABASE_ID=
APPWRITE_SUBMISSIONS_COLLECTION_ID=
APPWRITE_ORDERS_COLLECTION_ID=
APPWRITE_MESSAGES_COLLECTION_ID=
APPWRITE_DELIVERABLES_COLLECTION_ID=
APPWRITE_REVISIONS_COLLECTION_ID=
APPWRITE_CUSTOMER_ASSETS_BUCKET_ID=
APPWRITE_DELIVERABLES_BUCKET_ID=

# Digistore24
DIGISTORE=
```

> The server-side `APPWRITE_*` collection/bucket IDs typically mirror their
> `NEXT_PUBLIC_*` counterparts.

### Appwrite Setup

Provision the database, collections, and buckets with the setup script, then run
any migrations as needed:

```bash
node scripts/setup-appwrite.mjs
```

### Develop

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check with `tsc` |
| `npm run format` | Format with Prettier |

## Adding shadcn/ui Components

```bash
npx shadcn@latest add button
```

Components are placed in `components/ui` and imported via:

```tsx
import { Button } from "@/components/ui/button";
```
