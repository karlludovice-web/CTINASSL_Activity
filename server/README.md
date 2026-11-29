# Ratewise API

The API provides business owner registration and login for the Ratewise React app.

## Run locally

1. Start MongoDB locally, or set `MONGODB_URI` to your MongoDB connection string.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` and a long random `AUTH_TOKEN_SECRET`.
3. From this directory, run `npm install` and then `npm run dev`.
4. In a second terminal, run the client with `npm run dev` from `../client`.

The API listens on `http://localhost:5001` by default. The Vite development server forwards `/api` requests there. The server loads `server/.env` automatically on Node.js 20.12 or newer.

Import `Ratewise-Insomnia.json` into Insomnia for ready-made health, registration, login, profile, update, and delete requests. After registering or logging in, copy the returned token into the Insomnia environment's `token` value before running the protected profile requests.

## Owner endpoints

- `POST /api/business-owners/register` with `{ "ownerName", "businessName", "email", "password" }`
- `POST /api/business-owners/login` with `{ "email", "password" }`
- `GET /api/business-owners/me` with `Authorization: Bearer <token>`
- `PUT /api/business-owners/me` with the bearer token and optional `ownerName` / `businessName` fields
- `DELETE /api/business-owners/me` with the bearer token
- `GET /api/health` to check server status
- `GET /api/business-owners` lists stored owner profiles without a token in local development (password hashes are excluded); disabled when `NODE_ENV=production`

Passwords must contain at least 8 characters. Registration and login return a bearer token and a public owner profile.
