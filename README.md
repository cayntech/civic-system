# Civic System

Civic System is the SMS outreach and feedback platform built by **Hopeline Foundation** for the project **Inclusive Voices — Youth and Women Empowerment for Electoral Participation in Somalia**.

It lets a team manage recipients and recipient groups, organise SMS campaigns, send or schedule civic education messages, collect replies from recipients, answer them automatically, and follow results on dashboards and exportable reports.

<!-- À confirmer par Hopeline: one or two sentences, in your own words, on how the platform was used in Inclusive Voices (audiences, regions, kind of messages, period). -->

- **Live platform:** https://dash.hopelinefoundation.org/
- **Supported by:** the [Election Civic Tech Fund](https://electioncivictechfund.africtivistes.com/fr/projects/11), managed by AfricTivistes.
- **Licence:** [MIT](LICENSE) — © 2026 Hopeline Foundation

## Features

- **Recipients and groups:** create recipients one by one or upload them in bulk from an Excel file, organise them into groups, export them to Excel.
- **Campaigns:** group messages and their results under a campaign.
- **SMS messages:** write a message, choose who receives it (selected recipients, groups, locations, everyone, or a filter on status, opt-in and gender), send it now or schedule it, reschedule it, and follow its delivery.
- **Message triggers and delivery logs:** every send is recorded with its delivery status, which is checked with the SMS gateway in the background.
- **Replies and auto-replies:** replies sent by recipients are received through a webhook and stored as feedback. Each message can have auto-reply rules that answer a given reply (for example `1` or `YES`) or any reply.
- **Dashboards and reports:** system and SMS dashboards; campaign, SMS, feedback, recipient and user reports, with Excel export.
- **Users, roles and permissions:** role-based access control (CASL), two-factor authentication for users.
- **Settings:** SMS provider credentials and mail (SMTP) settings are managed from the admin interface.
- **Languages:** the admin interface is available in English, Somali and Arabic.

## How it works

The repository holds two applications that run side by side:

```
civic-system/
├── admin/                # Web admin interface (React + Vite + Tailwind), served by nginx
├── api/                  # REST API and background jobs (NestJS + MongoDB)
├── docker-compose.yml    # Runs api + admin together
├── ui-registry.md        # UI patterns used in the admin interface (for developers)
└── LICENSE               # MIT
```

```
Browser ──> admin (nginx, port 80)
              ├── /        → admin web app (static build)
              └── /api/    → proxied to api:9000/api/v1/
                                 │
                                 ├── MongoDB (external, via MONGODB_URI)
                                 └── Hormuud SMS API (smsapi.hormuud.com)
```

- **`api/`** is a NestJS application. All routes are under the `/api/v1` prefix. It stores its data in MongoDB (Mongoose) and runs scheduled jobs (`@nestjs/schedule`): scheduled messages are processed every minute, pending SMS are sent every 30 seconds, results are reconciled every minute, and delivery statuses are checked with the gateway every 2 minutes.
- **`admin/`** is a React single-page application built with Vite. In Docker it is built and served by nginx, which also forwards `/api/` requests to the `api` container (see `admin/nginx.conf`).
- **SMS gateway:** sending is implemented for the **Hormuud** gateway, which is also used for numbers of the Somnet, Telesom and Golis networks. The operator is detected from the Somali number prefix (`api/src/sms/utils/phone-number.util.ts`). Other operators and international numbers are not supported yet.
- **Replies from recipients:** the gateway can post incoming SMS to the public webhook `POST /api/v1/sms-messages/receive`.
  <!-- À confirmer par Hopeline: how the inbound webhook is registered with Hormuud (URL used, any settings on the gateway side). -->

## Requirements

- Docker and Docker Compose (to run with `docker-compose`), or Node.js 20 and pnpm 10 (to run each app locally)
- A **MongoDB** database (not included in `docker-compose.yml`; a local server or a hosted cluster such as MongoDB Atlas both work, `mongodb+srv://` URIs are supported)
- **Hormuud SMS API** credentials to send real messages
- An SMTP account if you want the platform to send emails (password reset, test email)

## Quick start with Docker Compose

1. **Clone the repository**

   ```bash
   git clone https://github.com/cayntech/civic-system.git
   cd civic-system
   ```

2. **Configure the API** — copy the example file and fill it in (see [Environment variables](#environment-variables)):

   ```bash
   cp api/.env.example api/.env
   ```

   `PORT` must be `9000` when running with Docker, because nginx forwards `/api/` to `api:9000`.

3. **Configure the admin build** — the admin app reads `VITE_API_URL` when it is built. With Docker, the API is reached through nginx on the same domain, so set it to `/api`:

   ```bash
   cp admin/.env.example admin/.env.production
   ```

   <!-- À confirmer par Hopeline: how VITE_API_URL is set for the production build today (admin/.env is excluded from the Docker build by admin/.dockerignore, and without it the app falls back to http://localhost:3000/api/v1). -->

4. **Expose the admin port** — in `docker-compose.yml` the `ports` lines are commented out, so nothing is published on the host. To try the platform locally, uncomment the `admin` port mapping (`"80:80"`, or for example `"8080:80"`). In production, put the `admin` container behind your reverse proxy on the `civic-sms-network` network.

   <!-- À confirmer par Hopeline: how the production server exposes the platform (reverse proxy, HTTPS). -->

5. **Build and start**

   ```bash
   docker compose up -d --build
   ```

6. **Sign in** — open the admin interface (for example http://localhost:8080). On first start with an empty database, the API creates the `Admin` role, a first administrator and the SMS provider entries:

   - email: `admin@example.com`
   - password: `Admin@123`

   **Change this password immediately**, or change the first user's details in `api/src/database/seeders/user.seeder.ts` before the first start.

7. **Set up SMS sending** — in the admin interface, go to **Settings → SMS providers** and enter the Hormuud username and password. Then set up mail in **Settings → Mail** if needed.

## Run locally without Docker (development)

API:

```bash
cd api
cp .env.example .env      # set MONGODB_URI, JWT_SECRET; PORT defaults to 5000
pnpm install
pnpm start:dev            # http://localhost:5000/api/v1
```

Admin:

```bash
cd admin
echo "VITE_API_URL=http://localhost:5000/api/v1" > .env
pnpm install
pnpm dev                  # Vite dev server, http://localhost:5173 by default
```

Other API scripts: `pnpm build`, `pnpm start:prod`, `pnpm test`, `pnpm lint`, `pnpm seed` (roles, first admin, SMS providers), `pnpm seed:sms`.

## Environment variables

### API (`api/.env`)

| Variable | Required | Default in code | Purpose |
|---|---|---|---|
| `MONGODB_URI` | yes | `mongodb://localhost:27017/SOMRevision` | MongoDB connection string |
| `JWT_SECRET` | yes | — | Secret used to sign login tokens. Use a long random value |
| `PORT` | yes with Docker | `5000` | Port the API listens on. Must be `9000` with the provided nginx config |
| `FRONTEND_URL` | recommended | `http://localhost:3000` | Public URL of the admin interface, used in links sent by email (password reset) |
| `NODE_ENV` | no | `development` (`production` in the Docker image) | Runtime environment |
| `JWT_ACCESS_EXPIRATION` | no | `15m` | Lifetime of access tokens |
| `JWT_REFRESH_EXPIRATION` | no | `7d` | Lifetime of refresh tokens |
| `JWT_EXPIRATION_TIME` | no | `3600s` | Token lifetime used by the JWT module |
| `BCRYPT_SALT_ROUNDS` | no | `10` | Password hashing cost |
| `COMPANY_ADDRESS`, `COMPANY_EMAIL`, `COMPANY_PHONE` | no | placeholders | Contact details shown in email templates |

SMS gateway and SMTP credentials are **not** environment variables: they are stored in the database and edited from **Settings** in the admin interface. `api/src/config/config.ts` also reads `REDIS_*` and `HORMUUD_*` variables, but the current code does not use them, so they can be left unset.

### Admin (`admin/.env`, read at build time)

| Variable | Default in code | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000/api/v1` | Base URL of the API. Use `/api` behind the provided nginx, or the full API URL in development |

## Reusing this project

Civic System is released under the **MIT licence** (see [LICENSE](LICENSE)). You may use, copy, modify, adapt and redistribute it, including for another country, another election or another civic programme, on one condition: **keep the copyright notice and the licence text** in your copy.

When you reuse it, we ask (this is a request, not a licence condition):

- to mention that Civic System was created by Hopeline Foundation for the Inclusive Voices project, with a link to this repository;
- to tell us how you use it, so we can share what we learned. <!-- À confirmer par Hopeline: contact for reuse questions (email or GitHub issues). -->

Things to adapt for another context:

- **Phone numbers and operators** are Somali (`+252` and operator prefixes in `api/src/sms/utils/phone-number.util.ts`).
- **SMS gateway:** only Hormuud is implemented (`api/src/sms/utils/hormuud-sms.util.ts`). To use another gateway, add its client next to it and connect it in `api/src/sms/sms.service.ts`.
- **Interface languages** are in `admin/public/locales/` (`en`, `so`, `sa`).

<!-- À confirmer par Hopeline: does the methodology of Inclusive Voices (how messages were written, adapted and distributed) exist as a document that can be linked here? -->

## Contributing

Issues and pull requests are welcome. For interface changes, follow the patterns described in [`ui-registry.md`](ui-registry.md). Never commit `.env` files: they are ignored by `.gitignore`, only `.env.example` files are tracked.

<!-- À confirmer par Hopeline: preferred way to contribute or report a security issue. -->

## Credits

Developed by Hopeline Foundation <!-- À confirmer par Hopeline: development team or partner to credit (the repository is hosted under the cayntech organisation). --> with the support of the Election Civic Tech Fund, managed by AfricTivistes.
