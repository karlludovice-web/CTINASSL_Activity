# Ratewise API

The API provides customer and business owner accounts for the Ratewise React app.

## Run locally

1. Start MongoDB locally, or set `MONGODB_URI` to your MongoDB connection string.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` and a long random `AUTH_TOKEN_SECRET`. Give the MongoDB user read/write access to the legacy database and both new databases.
3. From this directory, run `npm install` and then `npm run dev`.
4. In a second terminal, run the client with `npm run dev` from `../client`.

Business owner accounts are stored in the `ratewise_business` database; customer accounts are stored in `ratewise_customers`. At startup, any existing business-owner and customer records missing from the new databases are copied from the legacy `ratewise` database. The original records are left in place. These names can be changed with `BUSINESS_DB_NAME`, `CUSTOMER_DB_NAME`, and `LEGACY_DB_NAME`.

The API listens on `http://localhost:5001` by default. The Vite development server forwards `/api` requests there. The server loads `server/.env` automatically on Node.js 20.12 or newer.

Business records are stored in the `businesses` collection in the `ratewise_business` database. Each record stores its business name and the `BusinessOwner` document ID in its `owner` field.

Customer reviews are stored in the `customer reviews` collection in the `ratewise_customers` database. Each review records its customer document ID, customer name, business name, rating, experience type, and review text.

Import `Ratewise-Insomnia.json` into Insomnia for ready-made health, registration, login, profile, update, and delete requests. After registering or logging in, copy the returned token into the Insomnia environment's `token` value before running the protected profile requests.

## Owner endpoints

- `POST /api/business-owners/register` with `{ "ownerName", "businessName", "email", "password" }`
- `GET /api/businesses` lists businesses in the `businesses` MongoDB collection with their owner names
- `GET /api/businesses/mine` lists the signed-in owner's businesses
- `POST /api/businesses` with `{ "name" }` and the owner's bearer token adds a business to the signed-in owner's account
- `POST /api/customers/register` with `{ "name", "email", "password" }`
- `POST /api/customers/login` with `{ "email", "password" }`
- `POST /api/business-owners/login` with `{ "email", "password" }`
- `POST /api/accounts/login` with `{ "email", "password" }` to log in to either account type; the response includes `accountType`
- `GET /api/business-owners/me` with `Authorization: Bearer <token>`
- `GET /api/customers/me` with `Authorization: Bearer <token>`
- `POST /api/customer-reviews` with the customer bearer token and `{ "businessName", "rating", "type", "text" }`
- `GET /api/customer-reviews/mine` with the customer bearer token lists that customer's reviews
- `GET /api/customer-reviews` lists reviews for the public Ratewise review feed
- `PUT /api/customers/me/preferences` with the bearer token and `reviewDisplayName` (`full`, `first_name`, or `anonymous`)
- `PUT /api/business-owners/me` with the bearer token and optional `ownerName` / `businessName` fields
- `DELETE /api/business-owners/me` with the bearer token
- `GET /api/health` to check server status
- `GET /api/business-owners` lists stored owner profiles without a token in local development (password hashes are excluded); disabled when `NODE_ENV=production`

Passwords must contain at least 8 characters. Registration and login return a bearer token and the public profile for the corresponding account type.
