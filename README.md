# Work Request Management

A simple work tracker. Developers add the works people ask for, then start and end tasks on them with the time, what was done and the progress. The manager sees everything on the dashboard and in reports.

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
- [Lesson 5: Works and tasks](docs/learn/05-works-and-tasks.md)
- [Lesson 6: Dashboards and reports](docs/learn/06-dashboards-and-reports.md)
- [Lesson 7: The Plan page](docs/learn/07-plan.md)

