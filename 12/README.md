# Krushnam Polymer — Billing (Next.js + PostgreSQL)

GST billing software: invoices (CGST/SGST or IGST), payments & balances, customers, products,
old-bill search, month-wise GST reports, CSV export, full backup/restore, and a login.

**Stack:** Next.js 14 (App Router) · Node.js API routes · Prisma · PostgreSQL · deploys on Vercel.

---

## 1. Run it on your PC first

1. Install **Node.js 18.17+** (https://nodejs.org).
2. Create a free PostgreSQL database at **https://neon.tech** (or Supabase). Copy its connection string.
3. In this folder:
   ```bash
   npm install
   cp .env.example .env        # Windows: copy .env.example .env
   ```
4. Open `.env` and fill in:
   - `DATABASE_URL` and `DIRECT_URL` — your connection string (same value in both is fine)
   - `ADMIN_USER`, `ADMIN_PASSWORD` — the login you will use
   - `AUTH_SECRET` — any long random text (32+ characters)
5. Create the tables, then start:
   ```bash
   npm run db:push
   npm run dev
   ```
6. Open http://localhost:3000 and sign in. On first run your 4 products (Emida, Glypho, Corozon, PET)
   and company details are created automatically.

## 2. Deploy to Vercel

1. Push this folder to a **private** GitHub repository (`.env` is git-ignored — never upload it).
2. On https://vercel.com → **Add New → Project** → import the repository.
3. Before clicking Deploy, open **Environment Variables** and add the same five variables:
   `DATABASE_URL`, `DIRECT_URL`, `ADMIN_USER`, `ADMIN_PASSWORD`, `AUTH_SECRET`.
4. Deploy. (Tables were already created in step 1.5 — it is the same database.)
5. Open your Vercel URL, sign in, and go to **Settings** to add your GSTIN and bank details,
   and **Products** to set your bottle rates.

> Using Vercel's own Postgres/Neon integration instead? Add the database from the Vercel
> dashboard, then copy its connection strings into `DATABASE_URL` / `DIRECT_URL`.

## Stock management

- **Products → “+ Stock”** adds stock (e.g. 10,000 Emida bottles). The first time you add stock to a product, tracking is switched on for it. You can also remove stock (damaged) or set an exact count after physical counting.
- **Creating an invoice** automatically reduces stock (invoice for 2,000 → stock 10,000 becomes 8,000). If stock is not enough the invoice is not saved.
- **Editing an invoice** adjusts only the difference; **deleting an invoice** puts the quantity back.
- **History** on each product shows every movement. Products you never add stock to are not tracked and behave as before.
- After updating the code, run `npm run db:push` once to add the new stock columns (existing data is kept).

## 3. Move your old HTML-version bills here

In the old single-file software: **Data & Backup → Download backup file**.
In this app: **Data & Backup → Restore from backup file…** and pick that file. (One time only —
restoring replaces everything in the database.)

## 4. Where is the data? What if my PC crashes?

Everything lives in the PostgreSQL database in the cloud — not on your PC. A crashed PC changes
nothing: sign in from any device. Extra safety: download a backup file from **Data & Backup**
every week and keep it on Google Drive / a pen drive. Neon also keeps point-in-time history
on its dashboard.

## Security notes

- Every page and API is behind the login (middleware). Use a strong `ADMIN_PASSWORD`.
- Keep the repository private and never commit `.env`.
- Totals are recalculated on the server for every invoice, so edited browser data can't change amounts.

## Project layout

```
app/(app)/…         screens (dashboard, invoices, customers, products, reports, backup, settings)
app/api/…           Node.js API routes (invoices, payments, customers, products, settings, backup, auth)
components/         InvoiceForm, InvoiceDoc (print layout), modals
lib/calc.js         GST / totals / status maths (shared by browser + server)
prisma/schema.prisma  database tables
middleware.js       login protection
```
