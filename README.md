# EasyShop

EasyShop is a small MERN storefront organized as a monorepo:

- `frontend/` — React, Vite, and Tailwind storefront
- `backend/` — Express API, MongoDB models, and seed script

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

   The seed command does not overwrite existing products.

The storefront can show preview products without a database connection, but placing orders requires MongoDB.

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
