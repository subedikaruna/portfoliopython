# portfoliopython

Karuna Subedi's portfolio: a React site with Karuna's 3D avatar, with a public blog, a private journal and a studio for managing all of it.

- `frontend/`: Vite, React and three.js, hosted on Vercel at https://www.karunasubedi.com.np
- `backend/`: Django REST API, hosted on Render at https://api.karunasubedi.com.np
- `supabase/`: the database, as Supabase migrations

## Run it locally

Database, with Docker running:

```bash
npm install
npx supabase start
```

This creates every table. `npx supabase db reset` starts again from empty.

Backend (http://localhost:8000), which uses that database unless `DATABASE_URL` says otherwise:

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py runserver
```

Frontend (http://localhost:5173), in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Checks: `python manage.py test` in `backend`, `npm run lint` and `npm run build` in `frontend`.

## Settings on Render

| Variable | Purpose |
| --- | --- |
| `SECRET_KEY` | Required. Any long random string. |
| `DATABASE_URL` | Required. The Supabase **Session pooler** address (port 5432) with your database password in it. |
| `ALLOWED_HOSTS` | `api.karunasubedi.com.np` |
| `CORS_ALLOWED_ORIGINS` | `https://www.karunasubedi.com.np,https://karunasubedi.com.np` |
| `GOOGLE_CLIENT_ID` | Turns on Google sign-in (see below). |
| `ADMIN_EMAILS` | Google accounts that can open `/studio`, separated by commas. |
| `CONTACT_EMAIL` | Where contact form messages are sent. |
| `RESEND_API_KEY` | Sends those emails through [Resend](https://resend.com). Or set the `EMAIL_*` variables for SMTP. |
| `DEFAULT_FROM_EMAIL` | Sender address. The default only delivers to the Resend account's own address; verify your domain in Resend to change it. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image uploads. Without them, uploads are lost on each deploy. |
| `VERCEL_DEPLOY_HOOK_URL` | Optional. Rebuilds the frontend when content is published, so link previews and the sitemap stay current. |

Build command:

```bash
pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate --check
```

`migrate --check` stops the deploy if the database is missing a migration. It changes nothing.

On Vercel, `VITE_API_BASE_URL` is the API address. It works with or without a trailing `/api`.

Deploy the backend before the frontend, because the new pages need the new endpoints.

## Database changes

Supabase migrations create and change the tables. Django only uses them, so do not run `manage.py migrate` on the hosted database.

1. Change `backend/api/models.py`, then run `python manage.py makemigrations`.
2. Run `npx supabase migration new <name>` and paste in the output of `python manage.py sqlmigrate api <number>`.
3. In the same file, lock each new table with `alter table public.<table> enable row level security;` and record the Django migration with `insert into public.django_migrations (app, name, applied) values ('api', '<migration name>', now());`.
4. Run `npx supabase db reset`, `python manage.py migrate --check` and `python manage.py test`.
5. Preview with `npx supabase db push --dry-run --remote`, then run `npx supabase db push --remote` before deploying the backend.

To connect this folder to the hosted project on a new computer:

```bash
npx supabase login
npx supabase link --project-ref keoqfcmeywvsmcoyrxzg
```

Every table has Row Level Security on with no policies, and the browser roles have no grants, so Supabase's Data API cannot read the journal or anything else.

## Google sign-in

1. In the [Google Cloud console](https://console.cloud.google.com/apis/credentials), create an OAuth client ID of type "Web application".
2. Under "Authorised JavaScript origins", add `https://www.karunasubedi.com.np`, `https://karunasubedi.com.np`, `http://localhost:5173` and `http://localhost`.
3. Copy the client ID (not the secret) into `GOOGLE_CLIENT_ID`.

Preview addresses show the live public projects and posts. Sign-in does not work on `*.vercel.app` preview addresses, because browsers do not send the API's session cookie from another site.

## Managing the site

Sign in at `/studio` with an account from `ADMIN_EMAILS` to edit projects, posts, the journal and the profile, and to read contact messages. Django's own admin at `/admin/` on the API still works.

The API checks the signed-in account on every journal and studio request. Journal images are kept in the database and served only after the same check.

## Artwork

The rocket and star are original models; `frontend/art-src/toys.py` is the Blender script that renders them. The avatar in `frontend/public/art` comes from `subedikaruna/subedikaruna`; `me-*.webp` and `karuna.webp` are poses from its wave animation, each merged from several neighbouring frames and then upscaled to 2160 pixels tall with Real-ESRGAN (`realesr-general-x4v3`) and SwinIR. `shot-*.webp` are screenshots of the project apps running. They show until the project has a live link in the studio, after which the API supplies a capture of the live site.
