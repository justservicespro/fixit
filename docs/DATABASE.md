# Database (Neon Postgres)

Connected through the Vercel > Neon integration, which sets `DATABASE_URL`. No manual migration: the table is created automatically the first time a form is submitted (`lib/db.js`).

## What is stored
`leads`: one row per website form submission (booking, technician application, technician request), saved **before** any email is attempted. So a Gmail outage can never lose a lead.

| Column | Meaning |
|---|---|
| `created_at`, `form_type`, `status` | When, which form, and your follow-up status (`new`, `contacted`, `quoted`, `won`, `lost`, `spam`) |
| `name`, `phone`, `email`, `service`, `location`, `message` | Common fields lifted out for easy filtering |
| `payload` (JSONB) | Every submitted field |
| `email_status` | `sent`, `failed`, `not-configured` or `pending` |
| `ip_hash` | Salted hash of the visitor IP (used only for rate limiting) |
| `source`, `page`, `user_agent`, `notes` | Attribution and your internal notes |

Google Sheets sync and email notifications continue to work exactly as before; the database is an additional, durable copy.

## Using it
- **Admin dashboard > Website Leads**: filter, update status, download CSV.
- **Admin dashboard > Technician Records**: everyone who applied (Premium, General, Automotive), Sheet history merged with the database; download all, Premium only, or General and Automotive.
- **Neon console > SQL editor** examples:
```sql
-- new leads from the last 7 days
SELECT created_at, form_type, name, phone, service, location FROM leads
WHERE created_at > now() - interval '7 days' AND status = 'new' ORDER BY created_at DESC;
-- leads where the email failed (follow up by phone)
SELECT * FROM leads WHERE email_status IN ('failed','not-configured') ORDER BY created_at DESC;
-- bookings by service
SELECT service, count(*) FROM leads WHERE form_type = 'booking' GROUP BY 1 ORDER BY 2 DESC;
```

## Privacy and retention
Leads hold personal data (names, phones, emails). Restrict Neon console access, keep `ADMIN_PASSCODE` private, and delete old rows you no longer need, for example:
`DELETE FROM leads WHERE created_at < now() - interval '24 months';`
Honour deletion requests by deleting the matching rows here and in the Google Sheet.

## Next steps (when you outgrow the Sheet)
Move the directory listings (`ArtisanListings`) into a `listings` table with an admin approve/suspend screen, and generate a page per listing (`/technician/<id>`). The skill IDs in `skills-data.json` are stable slugs, so the data moves over unchanged.
