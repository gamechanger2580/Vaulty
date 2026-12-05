# Vaultly

Vaultly is a self-hostable password manager for keeping account credentials in
one searchable place. It pairs a FastAPI backend with a React web app and can run
locally with SQLite or as a Docker Compose stack backed by PostgreSQL.

## Table of contents

- [Screenshots](#screenshots)
- [What you can do](#what-you-can-do)
- [How the security model works](#how-the-security-model-works)
- [Run with Docker Compose](#run-with-docker-compose)
- [Run locally for development](#run-locally-for-development)
- [Configuration](#configuration)
- [API overview](#api-overview)
- [Tests and build](#tests-and-build)
- [Project layout](#project-layout)
- [Current limitations](#current-limitations)

> **Project status:** Vault management, authentication, password generation,
> encrypted local ZIP backups, and password decryption are implemented.
> Backup import and changing a master password are not available yet.

## Screenshots

These screenshots use synthetic demo account details.

### Overview

![Vaultly overview page](docs/screenshots/overview.png)

### Sign in and registration

| Sign in | Create account |
| --- | --- |
| ![Vaultly sign-in page](docs/screenshots/login.png) | ![Vaultly registration page](docs/screenshots/register.png) |

## What you can do

- **Create an account and sign in** with an email address and master password.
  Access tokens are short-lived (15 minutes by default); refresh tokens are
  rotated and expire after up to 7 days without refresh by default. The refresh
  token is saved in browser storage, while its server-side hash is held in the
  database. Sessions survive page reloads and backend restarts; logging out
  revokes the session, and active tabs detect revocation on their next session
  check or API request.
- **Keep vault entries organized** with titles, usernames, associated emails,
  URLs, notes, categories, and favorites.
- **Manage entries** by creating, viewing, editing, and deleting them. Search
  and filter by category or favorites, then browse results page by page.
- **Generate passwords** with a configurable length and character set. Exclude
  similar-looking or ambiguous characters when useful, copy the result, and
  review its estimated strength.
- **Check password strength** for a password you enter and get suggestions.
- **Download an encrypted ZIP backup** locally using your master password.
- **Personalize the interface** with light or dark theme settings.

The web app is organized around an Overview, vault, categories, password
generator, and Settings. The Overview introduces the main features and a simple
getting-started flow. The backend also exposes interactive API documentation
at `/docs`.

### A typical Vaultly session

1. Create an account with an email address and a strong master password, then
   sign in to your private vault.
2. Add entries for the accounts you want to keep, organize them with
   categories, and mark frequently used entries as favorites.
3. Use search and filters to find an entry. Reveal an encrypted password by
   confirming your master password; copy it when needed.
4. Generate a new password or check the strength of one you plan to use.
5. In Settings, enter your master password to download an encrypted ZIP backup
   to your device. Vaultly does not send backups by email.

## How the security model works

- Entry passwords are encrypted with Fernet using a key derived from the
  master password and a per-user salt with PBKDF2-HMAC-SHA256. The default is
  100,000 iterations.
- The account master password is stored as a bcrypt hash, not as plaintext.
- Entry metadata (such as titles, usernames, URLs, notes, and categories) is
  stored in the database and is **not separately encrypted**.
- The backend receives the master password for authentication and for
  encryption/decryption operations. Vaultly is therefore **not a zero-knowledge
  password manager**: only run a backend you trust, and use HTTPS outside local
  development.
- Local ZIP backups use AES encryption and require the master password to
  open. Previously generated JSON backups use Fernet encryption and can be
  decrypted with the included utility below.
- If you lose your master password, Vaultly cannot recover your encrypted
  entry passwords. There is no password-reset flow.

Use a unique, strong master password. Do not reuse the development key or
database password shown in sample configuration. Rate-limiting dependencies are
present, but API rate limiting is not currently enabled.

### Decrypt a legacy JSON backup

New backups are downloaded as encrypted ZIP files. If you have an older
`.json.enc` backup, it is encrypted data, not a JSON document that can be
opened directly. With the backend dependencies installed, run:

```powershell
Set-Location backend
.\.venv\Scripts\python.exe scripts\decrypt_export.py "C:\path\to\vaulty_export.json.enc"
```

The script prompts for your master password and writes a plaintext `.json`
file beside the encrypted export. Keep that decrypted file private and delete
it securely when you no longer need it. A file named `.json.env` can also be
passed; the file contents, not its suffix, determine the format.

Older JSON exports created before key-derivation metadata was included need the
account's `users.salt` from the same database:

```powershell
.\.venv\Scripts\python.exe scripts\decrypt_export.py "C:\path\to\old-export.json.enc" --legacy-salt "ACCOUNT_SALT"
```

New exports do not need `--legacy-salt`.

## Run with Docker Compose

Docker Compose is the quickest way to run the full stack. It starts the
FastAPI backend, PostgreSQL, and the built web app.

1. Copy the sample configuration:

   ```powershell
   Copy-Item .env.example .env
   ```

   On macOS or Linux, use `cp .env.example .env`.

2. Edit `.env` and set a unique `SECRET_KEY` and `POSTGRES_PASSWORD`. Generate
   URL-safe values with:

   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(32))"
   ```

   Run it separately for each value. The sample intentionally leaves
   `SECRET_KEY` and `POSTGRES_PASSWORD` blank so Compose will refuse to start
   until you set them. Keep the database password URL-safe because Compose
   uses it in the database URL.

3. Build and start:

   ```bash
   docker compose up --build -d
   ```

Open the web app locally at <http://localhost:3000>. The Compose port is bound
to loopback and is not directly reachable from other machines. For public
access, put a host-level HTTPS reverse proxy in front of this port; do not
expose the HTTP container port directly. Its same-origin reverse proxy
provides the API at `/auth`, `/vault`, and `/generator`, interactive docs at
<http://localhost:3000/docs>, and a health endpoint at
<http://localhost:3000/health>. The backend is not published directly to the
host, so it can be scaled behind the frontend proxy:

```bash
docker compose up --build -d --scale backend=2
```

All backend replicas use the same PostgreSQL service. Startup serializes the
initial table creation; use a migration workflow for future schema changes.

Stop the stack with `docker compose down`. Add `-v` only if you deliberately
want to delete the PostgreSQL data volume.

For the hot-reload Compose setup, run
`docker compose -f docker-compose.dev.yml up --build` instead. Its frontend is
available at <http://localhost:5173>; stop it with
`docker compose -f docker-compose.dev.yml down`.

The production Compose frontend uses a same-origin reverse proxy, so the
browser does not need a public backend URL. For a standalone frontend build,
set `VITE_API_URL` in `frontend/.env` to a backend URL reachable by the user's
browser. The Compose file keeps backend credentials out of the frontend
container and the Docker build contexts exclude local environment files,
databases, and dependency folders.

## Run locally for development

### Backend

Python 3.12 is the version used by the Docker image. From the project root:

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload --port 8000
```

In macOS or Linux shells, activate the environment with
`source .venv/bin/activate` and copy the example with
`cp .env.example .env`. The backend example uses a local SQLite database by
default; PostgreSQL can be selected by changing `DATABASE_URL`.

### Frontend

In a second terminal, from the project root:

```powershell
Set-Location frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

On macOS or Linux, use `cp .env.example .env`. The development web app is at
<http://localhost:5173>. Its default API URL points to the local backend at
<http://localhost:8000>.

## Configuration

Use the root `.env.example` for Docker Compose and `backend/.env.example` for a
local backend. Keep real `.env` files out of version control.

| Variable | Used by | Purpose |
|---|---|---|
| `SECRET_KEY` | Backend | Signs JWTs; use a unique value of at least 32 characters. |
| `DATABASE_URL` | Backend | Async database connection. Local example uses SQLite; Compose configures PostgreSQL. |
| `POSTGRES_DB` | Compose | PostgreSQL database name. |
| `POSTGRES_USER` | Compose | PostgreSQL user. |
| `POSTGRES_PASSWORD` | Compose | PostgreSQL password; set a unique URL-safe value. |
| `APP_ENV`, `DEBUG` | Backend | Environment name and debug logging behavior. |
| `CORS_ORIGINS` | Backend | JSON array of allowed browser origins. |
| `PBKDF2_ITERATIONS` | Backend | Work factor for deriving encryption keys. |
| `VITE_API_URL` | Frontend | Optional browser-reachable backend URL for standalone builds. Compose uses its same-origin proxy. |

Local development uses a built-in development-only key when `SECRET_KEY` is
unset. Before deploying with `APP_ENV=production`, configure a unique key; the
backend rejects its known development keys at startup.

## API overview

All vault routes require an authenticated bearer token. Request and response
schemas are available in the FastAPI docs at `/docs`.

| Route | Purpose |
|---|---|
| `POST /auth/register` | Create an account. |
| `POST /auth/login` | Sign in and receive tokens. |
| `POST /auth/refresh` | Request a refreshed token pair. |
| `POST /auth/logout` | Sign out and clear the account's refresh-token state. |
| `GET /auth/me` | Read the signed-in account profile. |
| `GET /vault` | List entries with pagination, search, category, and favorites filters. |
| `POST /vault` | Create an entry. |
| `GET /vault/{entry_id}` | Read an entry. |
| `PATCH /vault/{entry_id}` | Update an entry. |
| `DELETE /vault/{entry_id}` | Delete an entry. |
| `GET /vault/stats` | Read vault summary statistics. |
| `POST /vault/{entry_id}/decrypt` | Decrypt one entry after master-password verification. |
| `POST /vault/export` | Download an encrypted ZIP backup. |
| `POST /generator/generate` | Generate a password from the supplied options. |
| `POST /generator/strength` | Estimate password strength and return suggestions. |
| `GET /generator/presets` | List the available generator presets. |

## Tests and build

Run backend tests from `backend`:

```bash
python -m pytest
```

Build and type-check the frontend from `frontend`:

```bash
npm ci
npm run build
```

## Project layout

```text
backend/
  app/
    api/routes/       FastAPI endpoints
    core/             Authentication and cryptography helpers
    models/           SQLAlchemy database models
    schemas/          Pydantic request and response models
    services/         Vault, authentication, and generator logic
  alembic/            Database migration configuration
  tests/              Backend tests
frontend/
  src/
    components/       Shared layout, form, and vault components
    pages/            Overview, vault, categories, generator, and settings
    services/         API client
    store/            Client-side state
docker-compose.yml    Production-style local stack
docker-compose.dev.yml
                      Compose stack with source mounts and hot reload
```