# Work Request Management

One pipeline for software work requests: a requester fills in a form from a link, a manager approves and orders it, and a developer builds it and logs daily progress.

## Run it

Needs Node.js 22 and a PostgreSQL database. Copy `.env.example` to `.env` and fill it in.

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app while you code; the page updates when you save |
| `npm run lint` | Checks the code for common mistakes |
| `npm run build` | Checks types and builds the version for real users |
| `npm start` | Runs the built version |

## Documents

- [Requirements](docs/REQUIREMENTS.md): what the system does
- [Phases](docs/PHASES.md): the order we build it in
- [Lesson 1: Project setup](docs/learn/01-project-setup.md): how the setup works
- [Lesson 2: The database](docs/learn/02-database.md)
- [Lesson 3: Login and roles](docs/learn/03-login-and-roles.md)
- [Lesson 4: Deployment](docs/learn/04-deployment.md)
- [Lesson 5: How a request travels](docs/learn/05-requests.md)
- [Lesson 6: Daily work, messages and reports](docs/learn/06-daily-work-and-reports.md)

## Email (optional)

Notifications always appear inside the app. To also send them by email, fill in the `SMTP_` lines in `.env` and restart.
