# EasyShop

EasyShop is a small MERN storefront organized as a monorepo:

- `frontend/` — React, Vite, and Tailwind storefront
- `backend/` — Express API, controllers, routes, MongoDB models, and seed script

## Requirements

- Node.js 20.19 or newer
- MongoDB Atlas (or another MongoDB deployment)

## Run locally

1. From the project root, install all workspace dependencies:

   ```sh
   npm install
   ```

2. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`. The database name should be `EasyShop`.

3. Start the frontend and backend from the project root:

   ```sh
   npm run dev
   ```

   Open `http://localhost:5173`. Vite proxies local `/api` requests to Express on port 5000.

4. Seed example products into an empty database:

   ```sh
   npm run seed
   ```

   The seed command inserts missing sample products by name and leaves existing products, stock, and prices unchanged.

   You can also run `npm run seed` from inside `backend/`. Run the command once; don't paste it twice.

The storefront can show preview products without a database connection, but placing orders requires MongoDB.

Backend API handlers are organized under `backend/server/controllers/` and
`backend/server/routes/`. User, product, and order schemas are in
`backend/server/models/`; the admin dashboard API is handled by the admin
controller and is displayed at `/admin` in the frontend.

## Deploy to Vercel

Deploy each directory as a separate Vercel project from the same GitHub repository:

### Backend project

1. Set the Vercel project **Root Directory** to `backend`.
2. Add `MONGODB_URI` and `FRONTEND_URL` under **Project Settings → Environment Variables**. `FRONTEND_URL` should be the deployed frontend origin, such as `https://easyshop.vercel.app`.
3. Deploy. The Express API is exposed at `/api/*`.

### Frontend project

1. Set the Vercel project **Root Directory** to `frontend`.
2. Add `VITE_API_URL` with the deployed backend origin, such as `https://easyshop-api.vercel.app` (no trailing slash).
3. Deploy. Vercel builds the Vite app from `dist`.

Add your Vercel frontend origin to MongoDB Atlas network access as needed. Never commit `.env` files or put database credentials in frontend variables.

The checkout is a demonstration flow only; it does not collect payment details or process payments.

## Admin dashboard

Open `/admin` on the frontend to sign in and view store stats, recent orders, and inventory. Admins can update order status.

Set these variables in `backend/.env` for local use and in the backend Vercel project's environment settings for deployment:

- `ADMIN_EMAIL` — administrator sign-in email
- `ADMIN_PASSWORD_HASH` — bcrypt hash of a fresh admin password
- `ADMIN_JWT_SECRET` — a private random signing key
- `JWT_SECRET` — a separate private signing key for customer sessions

Generate the hash and JWT secret locally from an interactive terminal:

```sh
cd backend
npm run hash-admin-password
```

The password prompt is hidden and requires a password between 12 and 72 UTF-8 bytes. Put the printed hash and secrets directly into your local `backend/.env` and Vercel's backend environment variables; never commit them or paste them into chat. After changing Vercel variables, redeploy the backend.

Customers must create an account or sign in before checkout. Successful sign-in returns them to checkout, and orders are associated with that account and appear in its order history. Passwords are stored as bcrypt hashes. Set `JWT_SECRET` in the backend environment before enabling registration and sign-in.
