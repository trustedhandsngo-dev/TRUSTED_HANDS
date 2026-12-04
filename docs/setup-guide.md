# Setup guide (local development)

For containers, see [docker-guide.md](docker-guide.md). For production, see [deployment-guide.md](deployment-guide.md).

## Prerequisites
- Node.js **22.13 or newer** and npm
- MongoDB **8** running as a **replica set** (a single member is enough), or a MongoDB Atlas cluster
- Git (optional)

A replica set is required because donation verification and event registration use transactions.

## 1. Start MongoDB

Local installation:

```bash
mongod --dbpath ./mongo-data --replSet rs0 --bind_ip 127.0.0.1
# in another terminal, once only:
mongosh --eval "rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: '127.0.0.1:27017' }] })"
```

Or run only the database from the development Compose file (see the Docker guide). Or use an Atlas connection string.

## 2. Install

```bash
cd backend  && npm ci
cd ../frontend && npm ci
```

## 3. Configure

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

In `backend/.env` set the three secrets. Generate each one separately:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

The defaults work for everything else locally. Without Cloudinary, files are stored in `backend/uploads`. Without Brevo, **no email is delivered**: each message is saved as a preview in the `emaillogs` collection. All variables: [environment-variables.md](environment-variables.md).

## 4. Add demonstration content (optional)

```bash
cd backend
npm run seed                  # website content
npm run seed -- --activity    # or: content plus fictional donations, volunteers, registrations, inquiries
```

Choose one. Sample records are labelled, use the unusable address domain `sample.invalid` and invalid payment details, and switch search-engine listing off. Remove them with `npm run seed -- --remove`. The seed refuses to run over real content, and in production without `--force`.

## 5. Create the first administrator

```bash
cd backend
npm run create-admin -- --email=you@example.org --name="Your Name"
```

A one-time password is printed once and must be changed at first sign-in. To choose it yourself, set the `ADMIN_PASSWORD` environment variable for that command (at least 10 characters). There is no default password.

Alternative: set `ADMIN_SETUP_SECRET` (16 or more characters) and open `/admin/setup`. The screen works only while no Super Admin exists. Remove the variable afterwards.

Locked out? `npm run create-admin -- --email=you@example.org --recover` resets the password and two-factor authentication.

## 6. Run

```bash
# terminal 1
cd backend && npm run dev          # http://localhost:5000
# terminal 2
cd frontend && npm run dev         # http://localhost:5173
```

Open http://localhost:5173. The admin area is at `/admin/login`; volunteers sign in at `/volunteer/login`. The Vite server forwards `/api` to the backend.

## 7. First configuration
Follow the checklist in [admin-guide.md](admin-guide.md#first-day-checklist).

## Troubleshooting
| Symptom | Cause and fix |
|---|---|
| `Invalid environment configuration` | A required variable is missing or too short; the message names it |
| `Transaction numbers are only allowed on a replica set` | Start MongoDB with `--replSet` and run `rs.initiate()` |
| Sign-in says the request origin is not allowed | The address in the browser differs from `FRONTEND_URL`; add it to `CORS_ORIGINS` |
| Signed out on every reload over plain HTTP | `COOKIE_SECURE=true` with HTTP; set it to `false` locally only |
| Email "sent" but nothing arrives | Without Brevo credentials messages are previews only. Check Settings in the admin area |
| Too many attempts | Sign-in limit reached; wait 15 minutes |
