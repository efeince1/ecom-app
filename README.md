# MiniCommerce

Educational full-stack e-commerce app built with Next.js for the Jr. Front End Developer course.

## Tech stack

- Next.js 16 (App Router, TypeScript)
- Tailwind CSS + shadcn/ui, light/dark theme with next-themes
- Auth0 (`@auth0/nextjs-auth0` v4) for authentication and roles
- MongoDB Atlas + Prisma 6

## Features (Lesson 38)

- Sign up, login and logout with Auth0
- Responsive navbar (Home | Cart | Admin | Login) with cart icon and mobile menu
- Light / dark / system theme
- Protected user routes (`/profile`), checked in `src/proxy.ts` and in the `(logged-in-user-only)` layout
- Protected admin routes (`/admin`) using an Auth0 `admin` role; non-admins are redirected to `/unauthorized`
- Profile page where users can view and update their name, contact email, theme and shipping address (saved in MongoDB)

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
```

And a `.env` file (used by Prisma):

```env
DATABASE_URL="mongodb+srv://<user>:<password>@<cluster>/minicommerce?retryWrites=true&w=majority"
```

### Auth0 setup

- Allowed Callback URLs: `http://localhost:3000/auth/callback`
- Allowed Logout URLs: `http://localhost:3000`
- Create an `admin` role and a Post Login Action that adds `event.authorization.roles` to the ID token as the `https://minicommerce.app/roles` claim.

## Project structure

```
src/
├── app/
│   ├── (logged-in-user-only)/   # pages for logged-in users
│   │   ├── layout.tsx
│   │   └── profile/
│   ├── admin/                   # admin-only pages
│   ├── cart/
│   ├── unauthorized/
│   ├── layout.tsx
│   └── page.tsx
├── components/                  # navbar, theme, shadcn/ui
├── lib/                         # auth0, prisma, roles, user helpers
└── proxy.ts                     # Auth0 + route protection
```