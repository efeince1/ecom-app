# MiniCommerce

Educational full-stack e-commerce app built with Next.js for the Jr. Front End Developer course.

## Tech stack

- Next.js 16 (App Router, TypeScript, Cache Components)
- Tailwind CSS + shadcn/ui (Radix), light/dark theme with next-themes
- Auth0 (`@auth0/nextjs-auth0` v4) for authentication and roles
- MongoDB Atlas + Prisma 6
- Vercel Blob for product images
- Zod for validation

## Features

### Lesson 38 – Auth, theming and protected routes

- Sign up, login and logout with Auth0
- Responsive navbar (Home | Cart | Admin | Login) with cart icon and mobile menu
- Light / dark / system theme
- Protected user routes (`/profile`), checked in `src/proxy.ts` and in the `(logged-in-user-only)` layout
- Protected admin routes (`/admin`) using an Auth0 `admin` role; non-admins are redirected to `/unauthorized`
- Profile page where users can update their name, contact email, theme and shipping address (saved in MongoDB)

### Lesson 39 – Product management (admin)

- **Create product** (`/admin/products/new`) with multiple image upload (JPEG/PNG/WebP, max 2 MB each, up to 5 images), previews and client + server validation
- Images are uploaded to **Vercel Blob**; their URLs are stored in `Product.imageUrls`
- **Product list** (`/admin/products`) with image, price, stock, status and an Edit link
- **Edit product** (`/admin/products/[id]/edit`): update details, remove existing images and add new ones
  - `id`, `createdAt` and `updatedAt` are read-only; only whitelisted fields are saved on the server
  - Only image URLs that belong to the product can be kept
- **Delete product** with a confirmation dialog: images are deleted from Vercel Blob first, then the product from MongoDB
- If saving fails after an upload, the uploaded images are removed again (no orphan files)

## Getting started

```bash
npm install
npx prisma db push
npm run dev
```

Create a `.env.local` file:

```env
AUTH0_DOMAIN=
AUTH0_CLIENT_ID=
AUTH0_CLIENT_SECRET=
AUTH0_SECRET=
APP_BASE_URL=http://localhost:3000
BLOB_READ_WRITE_TOKEN=
```

And a `.env` file (used by Prisma):

```env
DATABASE_URL="mongodb+srv://<user>:<password>@<cluster>/minicommerce?retryWrites=true&w=majority"
```

### Auth0 setup

- Allowed Callback URLs: `http://localhost:3000/auth/callback`
- Allowed Logout URLs: `http://localhost:3000`
- Create an `admin` role and a Post Login Action that adds `event.authorization.roles` to the ID token as the `https://minicommerce.app/roles` claim.

### Vercel Blob setup

Create a **public** Blob store connected to the Vercel project (all environments) and copy `BLOB_READ_WRITE_TOKEN` into `.env.local`:

```bash
npx vercel link
npx vercel blob create-store minicommerce-images --access public --yes
npx vercel env pull .env.vercel   # copy BLOB_READ_WRITE_TOKEN, then delete this file
```

## Project structure

```
prisma/
└── schema.prisma                # User and Product models
src/
├── app/
│   ├── (logged-in-user-only)/   # pages for logged-in users (profile)
│   ├── admin/                   # admin-only pages
│   │   └── products/
│   │       ├── [id]/edit/       # edit product
│   │       ├── new/             # create product
│   │       ├── actions.ts       # create / update / delete Server Actions
│   │       └── page.tsx         # product list
│   ├── cart/
│   ├── unauthorized/
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── admin/                   # product form, delete button
│   └── ui/                      # shadcn/ui
├── lib/                         # auth0, prisma, blob, images, products, roles, validations
├── types/                       # shared TypeScript types
└── proxy.ts                     # Auth0 + route protection
```