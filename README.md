# PO Finance Platform - MERN

Suppliers upload a purchase order (PDF) and ask for an advance of **up to 60%** of its value.
Admins review each request by hand and release the money in two steps. No automatic scoring.

**Stack:** MongoDB + Mongoose, Express, React (Vite), Node.js. Auth is JWT + bcrypt. PDFs are stored privately on disk.

Frontend and backend are one project: in development Vite proxies `/api` to Express, and in
production Express serves the built React app, so **everything runs on one port**.

## 1. Setup (once)

You need Node 18+ and MongoDB running locally (or a free MongoDB Atlas URI).

```bash
npm run install:all                  # installs root, server and client packages
cp server/.env.example server/.env   # then open server/.env and set JWT_SECRET (and MONGO_URI if using Atlas)
npm run seed                         # creates the admin account
```

Admin login after seeding: `admin@example.com` / `Admin@12345` (change it in `server/.env` before seeding).

## 2. Run

**Development** (hot reload): `npm run dev` then open http://localhost:5173
(API runs on http://localhost:5000)

**Production** (single port):
```bash
npm run build
npm start        # open http://localhost:5000
```

## Deploy on Render

This repository includes a Render Blueprint in `render.yaml`. It builds the React app and starts the Express server as one web service. A paid Render plan is required for the persistent disk that keeps uploaded PDFs across deploys.

1. Create a MongoDB Atlas database and database user. In Atlas Network Access, allow the Render service's outbound IP addresses. Use `0.0.0.0/0` only if you accept the wider network exposure and use a strong database password.
2. In Render, choose **New → Blueprint** and connect this repository's `main` branch.
3. During setup, provide `MONGO_URI`, `ADMIN_EMAIL`, and a strong `ADMIN_PASSWORD`. Render generates `JWT_SECRET`; do not copy production secrets into the repository or chat.
4. After the first deploy is live, open the service Shell and run `npm run seed` once to create the admin account. Running it again resets that account's password to the configured `ADMIN_PASSWORD`.
5. Open the Render service URL. Check `<service-url>/api/health`; it should report `"status":"ok"` and `"db":"connected"`.

The Blueprint mounts a 1 GB persistent disk at `server/uploads` and runs one service instance. Keep the service at one instance while using local disk storage. Back up uploaded documents and the Atlas database regularly.

## 3. How to use

1. Open the app, choose **Supplier sign up**, create an account.
2. **New financing request**: upload a PDF, enter PO details, choose an advance (max 60%).
3. Sign out, sign in as the admin, open the request, read the PDF, then Start review / Approve / Reject.
4. Approved requests can be marked **Release advance** (first part paid) and then **Fully funded**.

## 4. Test with Postman

Import `postman/PO-Finance.postman_collection.json`. Run **Login** first; it saves `{{token}}`
for every other request. Use the supplier login for folders 2-3 and the admin login for folder 4.
For the upload request, select a PDF in the `document` form-data row.

## 5. API

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/api/health` | public | server and DB status |
| POST | `/api/auth/signup` | public | create SUPPLIER account |
| POST | `/api/auth/login` | public | returns `{ token, user }` |
| GET | `/api/auth/me` | any | current user |
| POST | `/api/purchase-orders` | supplier | multipart: `document`, `poNumber`, `buyerName`, `totalValue`, `currency`, optional `requestedAmount` |
| GET | `/api/purchase-orders` | any | own POs (admin: all) |
| POST | `/api/purchase-orders/:id/finance` | supplier | `{ requestedAmount }` |
| GET | `/api/purchase-orders/:id/document` | owner/admin | the PDF |
| GET | `/api/applications[?status=]` | any | own applications (admin: all) |
| GET | `/api/applications/:id` | owner/admin | one application |
| PATCH | `/api/applications/:id/status` | admin | `{ status, adminNotes }` |

Status flow: `PENDING -> UNDER_REVIEW -> APPROVED -> PARTIALLY_FUNDED -> FUNDED`, and `REJECTED` from PENDING / UNDER_REVIEW.

## 6. Folder map

```
server/src  index.js  config.js  seed.js  utils.js
            models/      User, PurchaseOrder, Application (business rules live here)
            routes/      auth, purchaseOrders, applications
            middleware/  auth (JWT + roles), upload (PDF), error
client/src  App.jsx  api.js  AuthContext.jsx  index.css
            pages/       Login, SupplierDashboard, NewRequest, AdminDashboard, AdminReview
            components/  Layout, StatusBadge, Stat, ApplicationsTable
postman/    collection
```

## 7. Notes

- Roles live only in MongoDB. Public sign-up can never create an admin.
- - PDFs sit in `server/uploads` and are only served through the authenticated endpoint. For production hosting with several instances or no paid disk, move them to private object storage (S3 or Cloudflare R2) and serve them through the same authenticated endpoint using short-lived signed URLs; back up the bucket and the Atlas database regularly.
  hosting with several servers, swap the storage in `middleware/upload.js` for S3 or similar.
- Amounts are stored as numbers rounded to 2 decimals. For real money, move to integer minor units.
- Not included (add before going live): email verification, password reset, audit log, tests.
