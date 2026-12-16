# MiniCommerce

Educational full-stack e-commerce app built with Next.js for the Jr. Front End Developer course.

## Tech stack

- Next.js 16 (App Router, TypeScript, Cache Components, Route Handlers)
- Tailwind CSS + shadcn/ui (Radix), light/dark theme with next-themes
- Auth0 (`@auth0/nextjs-auth0` v4) for authentication and roles
- MongoDB Atlas + Prisma 6
- Vercel Blob for product images
- Stripe (Products API + Checkout) for payments, test mode
- Zod for validation

## Features

### Lesson 38 – Auth, theming and protected routes

- Sign up, login and logout with Auth0
- Responsive navbar (Home | Cart | Admin | Login) with cart count and mobile menu
- Light / dark / system theme
- Protected user routes (`/profile`), checked in `src/proxy.ts` and in the `(logged-in-user-only)` layout
- Protected admin routes (`/admin`) using an Auth0 `admin` role; non-admins are redirected to `/unauthorized`
- Profile page where users can update their name, contact email, theme and shipping address (saved in MongoDB)

### Lesson 39 – Product management (admin)

- Create product with multiple image upload (JPEG/PNG/WebP, max 2 MB each, up to 5), previews and client + server validation
- Images are stored in Vercel Blob; their URLs in `Product.imageUrls`
- Product list with an Edit link; edit details, remove and add images
- `id`, `createdAt` and `updatedAt` are read-only; only whitelisted fields are saved
- Delete with confirmation: images are removed from Vercel Blob, then the product from MongoDB

### Lesson 40 – Stripe products, cart and checkout

- **Stripe sync (admin):**
  - Creating a product creates a Stripe Product with a default Price
  - Editing updates the Stripe Product; a price or currency change creates a new Price, makes it the default and archives the old one (Stripe prices can't be changed)
  - Deleting archives the Stripe Product and its Price (Stripe doesn't delete products with prices)
  - Every product in MongoDB has `stripeProductId` and `stripePriceId` (required fields); existing products were synced with `scripts/sync-stripe-products.mjs`
  - If saving to MongoDB fails, Stripe and Blob changes are rolled back
- **Storefront:** home page with active products, product detail page (`/products/[id]`)
- **Cart (localStorage):** add with quantity and stock limits, change quantity, remove, cart count in the navbar, sync between tabs. Prices are always loaded fresh from `GET /api/products`. One currency per cart.
- **Checkout:** `POST /api/stripe/checkout` (Route Handler wrapped in a shared `withAuth` helper, returns 401 when logged out) reads prices and stock from MongoDB and creates a Stripe Checkout Session with `stripePriceId` line items
- **Success page** (`/checkout/success`) verifies the session with Stripe, only shows it to the user who paid, and clears the cart; canceling returns to the cart with a message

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
STRIPE_SECRET_KEY=sk_test_...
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

### Stripe setup

1. Use a Stripe **sandbox / test mode** account and copy the secret key (`sk_test_...`) from Developers → API keys into `.env.local`.
2. Products that existed before the Stripe integration can be synced once with:

   ```bash
   node --env-file=.env --env-file=.env.local scripts/sync-stripe-products.mjs
   ```

3. Test cards: `4242 4242 4242 4242` (success), `4000 0025 0000 3155` (3D Secure), `4000 0000 0000 9995` (declined). Any future date and any CVC.

### Seed catalog

`scripts/seed-catalog.ts` fills the shop with the demo products in `scripts/catalog-data.ts`. It uses the same steps as the admin form (validation, image upload to Vercel Blob, Stripe product and price, MongoDB) and skips every product whose name already exists, so it can run again.

```bash
npm run seed:catalog              # dry run (default): checks data, images and the database, writes nothing
npm run seed:catalog -- --apply   # creates the missing products
```

`--apply` writes to the **shared** database, Stripe account and Blob store from `.env` / `.env.local`: the products appear on the live site at once. Make sure `STRIPE_SECRET_KEY` belongs to the same Stripe test account as production. The script prints a new / skipped / failed table and exits with code 1 if a product failed.

## Deployment

Live: **https://ecom-app-sandy-one.vercel.app** (Vercel; every push to `main` deploys to production)

### Environment variables

Set in Vercel → Settings → Environment Variables → Production. A change only takes effect after a new deployment.

| Variable | Where it comes from |
|---|---|
| `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET` | Auth0 → Applications → Settings |
| `AUTH0_SECRET` | A random 32-byte hex value, generated for production (not the local one) |
| `APP_BASE_URL` | The production URL, without a trailing slash |
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys (test mode) |
| `DATABASE_URL` | MongoDB Atlas connection string |
| `BLOB_READ_WRITE_TOKEN` | Added by Vercel when the Blob store is connected |

The `E2E_*` variables are for local tests only: never add them to Vercel.

### Auth0 application

Add the production URLs and keep the `localhost` entries for development:

- Allowed Callback URLs: `https://ecom-app-sandy-one.vercel.app/auth/callback`
- Allowed Logout URLs and Allowed Web Origins: `https://ecom-app-sandy-one.vercel.app`

### Orders

Orders and stock are written by a separate Stripe webhook service,
[ecom-backend](https://github.com/efeince1/ecom-backend), running at https://minicommerce-backend.onrender.com.
After checkout, the success page polls until the order appears.

### Try it

- Pay with the test card `4242 4242 4242 4242`, any future date and any CVC. No real money is charged.
- Test accounts are shared privately, never in this repository.

### Preview deployments

Pull requests get a preview build, but the app does not run there: the Auth0 and Stripe settings exist for production only.

## Project structure

```
prisma/
└── schema.prisma                # User and Product models
scripts/
├── catalog-data.ts             # demo catalog (data + image credits)
├── seed-catalog.ts             # npm run seed:catalog
└── sync-stripe-products.mjs     # one-time Stripe sync for existing products
src/
├── app/
│   ├── (logged-in-user-only)/   # profile
│   ├── admin/products/          # admin product list, new, [id]/edit, actions.ts
│   ├── api/
│   │   ├── products/            # GET: fresh product info for the cart
│   │   └── stripe/checkout/     # POST: create a Stripe Checkout Session
│   ├── cart/                    # cart page
│   ├── checkout/success/        # payment confirmation
│   ├── products/[id]/           # product detail
│   ├── unauthorized/
│   ├── layout.tsx
│   └── page.tsx                 # storefront
├── components/
│   ├── admin/                   # product form, delete button
│   ├── cart/                    # add to cart, cart view, checkout button
│   └── ui/                      # shadcn/ui
├── hooks/use-cart.ts            # localStorage cart (useSyncExternalStore)
├── lib/                         # auth0, prisma, blob, stripe, stripe-products, with-auth, ...
├── types/
└── proxy.ts                     # Auth0 + page protection
```

## Testing

Unit and snapshot tests use **Jest**, **React Testing Library** and **user-event**.
They need no network, database or real keys: Auth0, Prisma and Stripe are mocked.

```bash
npm test               # run all tests
npm run test:watch     # re-run tests on save
npm run test:coverage  # coverage report in coverage/lcov-report/index.html
```

### What is tested

Critical, error-prone code first:

| Area | Files | Covers |
|---|---|---|
| Roles | `lib/roles.ts` | Admin detection: only real arrays in our claim, exact matches |
| Auth guards | `proxy.ts`, `lib/admin.ts`, `lib/with-auth.ts`, `lib/user.ts` | Login redirect with `returnTo`, `/unauthorized`, 401, admin check for Server Actions, role saved to the DB |
| Checkout | `app/api/stripe/checkout/route.ts` | Validation, stock and currency checks, prices only from the DB, `metadata.auth0UserId` |
| Cart | `hooks/use-cart.ts` | Stock limit, currency rule, untrusted localStorage data, sync between tabs |
| Money and input | `lib/validations/product.ts`, `lib/products.ts`, `lib/images.ts` | Price to cents (rounding, comma), formatting, ObjectIds, image limits |
| Components | `QuantityInput`, `ProductCard`, `AddToCartButton` | User interactions, accessibility roles, one snapshot |

### Conventions

- Test files live next to the code: `roles.ts` → `roles.test.ts`.
- Server-side tests start with a `@jest-environment node` docblock; component tests run in jsdom.
- Only boundaries are mocked (Auth0, Prisma, Stripe, `next/image`), never our own functions.
- `server-only` is mapped to an empty module in `jest.config.ts`, so server files can be imported in tests.
- Snapshots: read the diff before running `npx jest -u`; commit `.snap` files.

CI (GitHub Actions) runs lint and tests on every pull request; the Vercel preview build type-checks the test files.

## E2E tests (Playwright)

End-to-end tests drive a real browser against the running app (`npm run dev`).
They live in `e2e/` and are named `*.spec.ts` (Jest ignores this folder).

### Setup

1. Two **dedicated Auth0 test users** (Username-Password, no MFA):
   - an admin with the `admin` role
   - a standard user without it
2. Add them to `.env.local` (see `.env.example`):
   `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`, `E2E_USER_EMAIL`, `E2E_USER_PASSWORD`
3. Stripe must be in **test mode** (`sk_test_...`); the admin test creates real Stripe products.
4. Install the browser once: `npx playwright install chromium`

### Commands

```bash
npm run test:e2e          # all e2e tests (starts the dev server if needed)
npm run test:e2e:ui       # UI mode: pick a test, watch every step
npm run test:e2e:report   # HTML report of the last run (screenshots + traces of failures)
npx playwright test --project=admin   # one project only
```

### Projects

| Project | Session | Covers |
|---|---|---|
| `setup` | – | Logs in once per run as admin and as customer through Auth0 (incl. the consent screen), checks the role, saves the session to `e2e/.auth/` (gitignored, never commit) |
| `logged-out` | none | Protected pages redirect to Auth0 with `returnTo`; checkout API 401; checkout from the cart goes to login |
| `admin` | admin | Product lifecycle: create with an image → admin table → shop → update → draft (hidden from the shop) → delete; form validation |
| `customer` | standard user | Profile (view, save, errors), no access to `/admin`, cart and checkout |

`logged-out`, `admin` and `customer` also run **axe** accessibility scans (WCAG 2.1 A/AA) in light mode;
the home page is scanned in dark mode too.

### What is real and what is mocked

- **Real:** the browser, the app, Auth0 login (once per run), MongoDB, Stripe test mode and Vercel Blob
  in the admin flow. Server Actions call these from the server, so the browser cannot intercept them.
- **Mocked with `page.route`:** the cart's `/api/products` request and the redirect to Stripe Checkout,
  so cart tests do not depend on database content and never open a real payment page.
- The admin test creates a product named `E2E Test Lamp <timestamp>` and deletes it at the end
  (also when a step fails). Stripe keeps archived copies in test mode.

### Not in CI (yet)

GitHub Actions runs lint and unit tests only. Running e2e tests in CI needs the Auth0, MongoDB,
Stripe and Blob secrets plus the test users as GitHub secrets; until then they run locally before
each pull request.

## Known limitations

- **JavaScript disabled:** pages with streamed content (the product list, orders, the profile and the
  admin pages) show their loading skeleton and never finish loading, because the streamed part is
  inserted by JavaScript.
- **Emails:** the order confirmation email is sent through Resend with its test domain, which only
  delivers to the email address of the Resend account owner. Other customers get no email until a
  verified domain is set up.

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
