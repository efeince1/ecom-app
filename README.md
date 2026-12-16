# MiniCommerce

[![CI](https://github.com/efeince1/ecom-app/actions/workflows/ci.yml/badge.svg)](https://github.com/efeince1/ecom-app/actions/workflows/ci.yml)

A full-stack web shop with Auth0 login, Stripe Checkout and an admin area, built with Next.js 16 as the final assignment of the Jr. Front End Developer course.

- **Live:** https://ecom-app-sandy-one.vercel.app
- **Webhook service:** [ecom-backend](https://github.com/efeince1/ecom-backend) (Express on Render), which writes orders and stock and sends the confirmation email

## Screenshots

| Home (desktop) | Home (mobile) |
|---|---|
| <img src="docs/screenshots/home-desktop.png" alt="Home page on a desktop: category filter, search and product grid" width="560"> | <img src="docs/screenshots/home-mobile.png" alt="Home page on a phone" width="200"> |

| Product page | Cart |
|---|---|
| ![Product page with price, stock and Add to cart](docs/screenshots/product.png) | ![Cart with two products and the order summary](docs/screenshots/cart.png) |
| **My orders** | **Order detail** |
| ![The customer's list of previous orders](docs/screenshots/my-orders.png) | ![Order detail with status steps, items and shipping address](docs/screenshots/order-detail.png) |
| **Admin: orders** | **Admin: order detail** |
| ![Admin order list with status filters](docs/screenshots/admin-orders.png) | ![Admin order detail with the next status button](docs/screenshots/admin-order-detail.png) |
| **Admin: users** | |
| ![Admin user list with order count and total spent](docs/screenshots/admin-users.png) | |

Email addresses, names and shipping addresses are masked.

## Assignment checklist

| Requirement | Where |
|---|---|
| Sign up, log in, log out | Auth0 (`/auth/login`, `/auth/logout`); *Sign up* opens the Auth0 sign-up screen. `src/proxy.ts` protects the pages |
| See and update own info (email, address) | `/profile`: name, contact email, shipping address and theme, validated with Zod and saved in MongoDB |
| View products | `/` (product grid), `/products/[id]` (detail with stock) |
| Cart and purchase | `/cart` (localStorage cart, prices always loaded fresh) → `POST /api/stripe/checkout` → Stripe Checkout → `/checkout/success` |
| Previous orders | `/orders` and `/orders/[id]` with status steps, items and shipping address |
| Order confirmation email | Sent once per order by ecom-backend through Resend |
| Admin: product CRUD | `/admin/products`: create, edit, delete; images in Vercel Blob; every change is synced to Stripe Products and Prices |
| Admin: all orders, status updates | `/admin/orders` (filters, pagination), `/admin/orders/[id]`: *Mark as shipped* → *Mark as delivered*; payment statuses come only from Stripe |
| Admin: all users | `/admin/users` with search by email, order count, total spent and a link to their orders |
| Mobile | Responsive from 375 px: menu sheet, admin tables become cards; tested in the Playwright `mobile` project |
| Deployment | Vercel (frontend), Render (webhook service), MongoDB Atlas |
| **Extras** | |
| Category filter and search | `/?category=…&q=…`, shareable URLs, the search is escaped before it reaches the database |
| Accessibility | axe (WCAG 2.1 A/AA) in the e2e tests, light and dark mode, `aria-current` navigation, focus states, labels |
| E2E tests | 118 Playwright tests in 5 projects, real Auth0 login |
| Idempotent webhooks | One order per Checkout Session (unique `stripeSessionId`), at-most-once email (in ecom-backend) |
| Seed script | `npm run seed:catalog`: dry run by default, can run again (skips existing products) |
| Admin dashboard | `/admin`: cards for orders to ship and orders that need review |

## Architecture

```mermaid
flowchart LR
    Browser["Browser"]
    subgraph Vercel
        Next["Next.js app<br/>pages, Server Actions, Route Handlers"]
    end
    Auth0["Auth0"]
    Checkout["Stripe Checkout"]
    Stripe["Stripe API<br/>products, prices, webhooks"]
    Backend["ecom-backend<br/>Express on Render"]
    Mongo[("MongoDB Atlas")]
    Blob["Vercel Blob<br/>product images"]
    Resend["Resend<br/>email"]

    Browser --> Next
    Browser -- "login" --> Auth0
    Browser -- "pay" --> Checkout
    Next -- "session" --> Auth0
    Next -- "checkout session, products" --> Stripe
    Next -- "Prisma" --> Mongo
    Next -- "upload" --> Blob
    Stripe -- "webhook events" --> Backend
    Backend -- "order + stock" --> Mongo
    Backend -- "confirmation" --> Resend
```

**Order flow.** The checkout route reads prices and stock from MongoDB (never from the browser) and creates a Stripe Checkout Session with the user's id in its metadata. After payment, Stripe sends `checkout.session.completed` to ecom-backend, which verifies the signature and saves the order and the stock change in one transaction; a repeated event finds the existing order and changes nothing. After the commit it sends the confirmation email through Resend, at most once per order. Meanwhile the success page polls `/api/orders/by-session` until the order exists, then shows it and clears the cart.

```
src/
├── app/            # routes: storefront, cart, checkout, orders, profile, admin, api
├── components/     # admin, cart, orders, ui (shadcn/ui)
├── hooks/          # use-cart (localStorage, synced between tabs)
├── lib/            # auth0, prisma, stripe, queries, validations, formatting
└── proxy.ts        # login and admin checks before a page renders
e2e/                # Playwright projects: setup, logged-out, admin, customer, mobile
scripts/            # seed-catalog, sync-stripe-products
```

## Tech stack

- **Next.js 16** (App Router, Cache Components, Server Actions, Route Handlers), React 19, TypeScript
- **Tailwind CSS 4** and shadcn/ui (Radix), light/dark theme with next-themes
- **Auth0** (`@auth0/nextjs-auth0` v4) with an `admin` role
- **MongoDB Atlas** with Prisma 6, **Zod** for validation
- **Stripe** (Products, Prices, Checkout, test mode), **Vercel Blob** for images
- **Jest** and React Testing Library, **Playwright** with axe-core, GitHub Actions

## Quality

- **Unit tests:** 485 Jest tests in 37 files. Auth0, Prisma and Stripe are mocked at the boundary; no network or keys needed.
- **E2E tests:** 118 Playwright tests against the running app with real Auth0, MongoDB, Stripe test mode and Vercel Blob. Projects: `setup` (logs in once as admin and customer), `logged-out`, `admin`, `customer` and `mobile` (Galaxy S8).
- **Accessibility:** axe scans (WCAG 2.1 A/AA) of the store, cart, profile, orders and admin pages, in light mode, the home page also in dark mode and the order pages at 375 px and 1280 px.
- **Lighthouse** (production, 16 December 2026; performance / accessibility / best practices / SEO):

  | Page | Mobile | Desktop |
  |---|---|---|
  | Home | 94 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
  | Product | 98 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |

- **Security:**
  - Admin access is checked three times: in `src/proxy.ts`, in the admin layout and at the start of every admin Server Action (`getAdminSession`), because actions are public endpoints.
  - Customer queries always filter by the user id from the session, never from the URL or a form, so another user's order looks like a missing page.
  - The product search is regex-escaped and length-limited; filters are checked against the allowed values.
  - Prices come from the database, not from the cart. Only whitelisted form fields are saved.
  - No secrets in the repository: `.env*` files are ignored (only `.env.example` with empty values is committed), and the whole history was scanned for keys.

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in the values, see below
npm run dev
```

The Prisma schema is in `prisma/schema.prisma`; `npm install` runs `prisma generate`. A new database needs `npx prisma db push` once.

### Environment variables

`.env.local` (see `.env.example`); Prisma also reads `DATABASE_URL` from `.env`:

| Variable | Where it comes from |
|---|---|
| `DATABASE_URL` | MongoDB Atlas connection string, e.g. `mongodb+srv://<user>:<password>@<cluster>/minicommerce` |
| `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET` | Auth0 → Applications → Settings |
| `AUTH0_SECRET` | A random 32-byte hex value (a different one for production) |
| `APP_BASE_URL` | `http://localhost:3000`, or the production URL without a trailing slash |
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys (test mode, `sk_test_...`) |
| `BLOB_READ_WRITE_TOKEN` | Added by Vercel when a public Blob store is connected to the project |
| `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`, `E2E_USER_EMAIL`, `E2E_USER_PASSWORD` | Dedicated Auth0 test users, for local e2e tests only (never on Vercel) |

### Auth0

- Allowed Callback URLs: `http://localhost:3000/auth/callback`, `https://ecom-app-sandy-one.vercel.app/auth/callback`
- Allowed Logout URLs and Web Origins: `http://localhost:3000`, `https://ecom-app-sandy-one.vercel.app`
- Create an `admin` role and a Post Login Action that adds `event.authorization.roles` to the ID token as the `https://minicommerce.app/roles` claim.

### Stripe

Use a sandbox / test mode account. Test cards: `4242 4242 4242 4242` (success), `4000 0025 0000 3155` (3D Secure), `4000 0000 0000 9995` (declined); any future date and any CVC. Products that existed before the Stripe integration were synced once with `scripts/sync-stripe-products.mjs`.

## Seed catalog

`scripts/seed-catalog.ts` adds the demo products from `scripts/catalog-data.ts` with the same steps as the admin form (validation, image upload, Stripe product and price, MongoDB). It skips products whose name already exists, so it can run again.

```bash
npm run seed:catalog              # dry run: checks data, images and the database, writes nothing
npm run seed:catalog -- --apply   # creates the missing products
```

`--apply` writes to the database, Stripe account and Blob store of your `.env` files: with the production values the products appear on the live site at once.

## Testing

```bash
npm test                  # unit tests (Jest)
npm run test:coverage     # coverage report in coverage/lcov-report/index.html
npm run test:e2e          # Playwright, starts the dev server if needed
npm run test:e2e:ui       # pick a test and watch every step
npx playwright test --project=admin --workers=2
```

- Unit tests live next to the code (`roles.ts` → `roles.test.ts`). Server tests use the `@jest-environment node` docblock; Jest runs in UTC.
- E2E setup: two Auth0 test users (one with the `admin` role) in `.env.local`, Stripe in test mode, and `npx playwright install chromium` once. Saved sessions go to `e2e/.auth/` (ignored by git).
- The e2e tests use the real database. Test orders have a `cs_e2e_` session id prefix and test products an `E2E` name; both are deleted after the run. The cart's `/api/products` call and the redirect to Stripe Checkout are mocked, so no payment page is opened.
- GitHub Actions runs lint and unit tests on every push and pull request to `main`. The e2e tests need the Auth0, MongoDB, Stripe and Blob secrets, so they run locally before each pull request.

## Deployment

- **Frontend:** Vercel; every push to `main` deploys to production. Set the variables above (except `E2E_*`) under Settings → Environment Variables; a change takes effect after the next deployment.
- **Webhook service:** [ecom-backend](https://github.com/efeince1/ecom-backend) on Render, https://minicommerce-backend.onrender.com, registered as the Stripe webhook endpoint.
- **Preview deployments** build every pull request, but login and checkout only work in production, where the Auth0 and Stripe settings exist.

## Known limitations

- **JavaScript disabled:** pages with streamed content (the product list, orders, the profile and the admin pages) stay on their loading skeleton, because the streamed part is inserted by JavaScript.
- **Emails:** Resend's test domain only delivers to the Resend account owner, so other customers get no email until a verified domain is set up.
- **Cold start:** the free Render instance sleeps when idle; the first webhook after a pause can take some seconds, and the success page keeps polling meanwhile.

## Test accounts

Test accounts for the admin and the customer role are shared privately with the instructor.

## Image credits

The demo catalog uses photos from [Unsplash](https://unsplash.com), free to use under the [Unsplash License](https://unsplash.com/license).

| Product | Photo |
|---|---|
| Fjord Wireless Headphones | [C D-X](https://unsplash.com/photos/flatlay-photography-of-wireless-headphones-PDX_a_82obo) |
| Lumo Portable Speaker | [Nicolas J Leclercq](https://unsplash.com/photos/white-and-silver-portable-speaker-on-brown-wooden-table-gbG65gRAGx4) |
| Blick Instant Camera | [Yucel M](https://unsplash.com/photos/white-and-black-point-and-shoot-camera-x4BnjRAHa0s) |
| Tyst Wireless Keyboard | [Clay Banks](https://unsplash.com/photos/silver-and-white-computer-keyboard-PXaQXThG1FY) |
| Fjäll Merino Sweater | [Ruta Gudeliene](https://unsplash.com/photos/a-pile-of-sweaters-sitting-next-to-each-other-NPPlYOnhBuQ) |
| Vinter Wool Beanie | [la crafter](https://unsplash.com/photos/gray-knitted-beanie-hat-y7NBxZuL-_w) |
| Regn Rain Jacket | [sayan Nath](https://unsplash.com/photos/person-in-raincoat-walks-through-misty-green-hills-go7CZKrjZ8I) |
| Mönster Wool Socks | [Anna Evans](https://unsplash.com/photos/three-pairs-of-patterned-socks-laying-on-a-white-sheet-gDtnXXUrd9k) |
| Lera Stoneware Mug | [Samantha Ram](https://unsplash.com/photos/white-ceramic-mug-Ha5_JcYArf0) |
| Hygge Knit Throw | [Sohail Asim](https://unsplash.com/photos/a-cream-colored-textured-towel-draped-over-a-basket-ftj5cJbA2UY) |
| Glöd Candle Set | [Sixteen Miles Out](https://unsplash.com/photos/white-pillar-candle-on-brown-wooden-table-7rGgIDEm6GM) |
| Ljus Table Lamp | [Joel Henry](https://unsplash.com/photos/brown-and-white-table-lamp-with-light-pdIwPL3HU2s) |
| Balans Yoga Set | [Samantha Sheppard](https://unsplash.com/photos/a-yoga-mat-with-two-blocks-on-top-of-it-b8Q5fHBsyik) |
| Källa Steel Bottle | [Bluewater Sweden](https://unsplash.com/photos/person-in-blue-denim-jacket-holding-stainless-steel-bottle-4Kd3svPFuEI) |
| Vandra Daypack 28 L | [Josiah Weiss](https://unsplash.com/photos/grey-and-black-hiking-backpack-and-cyan-tumbler-on-grey-rock-during-sunset-8sjBzL1IyMo) |
| Fika Trail Flask | [Kamil Szumotalski](https://unsplash.com/photos/man-in-blue-jacket-pouring-coffee-in-cup-outdoors-2AgviBGD4eY) |
| Anteckna Notebook | [Kelly Sikkema](https://unsplash.com/photos/a-blank-notebook-with-a-pen-on-striped-fabric-lbUGjGg0cvM) |
| Rost Coffee Beans 250 g | [With Mahdy](https://unsplash.com/photos/a-brown-paper-bag-sitting-on-top-of-a-white-table-wizWrRZJXSg) |
