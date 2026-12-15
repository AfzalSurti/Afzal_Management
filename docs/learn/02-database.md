# Lesson 2: The database

After this lesson you can read our table definitions, say how the app talks to the database, and change a table safely.

## 1. The idea

A **database** keeps data after the app stops. Ours is **PostgreSQL**. Data lives in **tables**: each row is one thing, each column is one fact about it.

We use **Prisma** so we can write TypeScript instead of SQL:

| We write | Prisma sends (simplified) |
|---|---|
| `prisma.user.findUnique({ where: { email } })` | `SELECT * FROM "User" WHERE email = ...` |
| `prisma.department.count()` | `SELECT COUNT(*) FROM "Department"` |

## 2. The files

| File | Job |
|---|---|
| `prisma/schema.prisma` | Describes our tables |
| `prisma/migrations/` | The SQL history of every table change |
| `prisma/seed.ts` | Adds starting data |
| `prisma.config.ts` | Settings for the Prisma commands |
| `src/lib/prisma.ts` | The one connection object the app uses |
| `.env` | Private addresses and passwords; never on GitHub |
| `.env.example` | The same names without the secrets |

## 3. Reading a table

```prisma
model User {
  id           String  @id @default(cuid())
  email        String  @unique
  passwordHash String
  role         Role
  active       Boolean @default(true)
}
```

- `@id`: the column that identifies each row.
- `@default(cuid())`: Prisma creates a random id for us.
- `@unique`: the database refuses a second user with the same email.
- `Role` is an **enum**: only `MANAGER` or `DEVELOPER` is allowed.
- `active`: when someone leaves, we switch them off instead of deleting them, so their history stays.

## 4. Migrations

A **migration** is a file with the SQL for one change. Every database runs the same files in the same order, so your laptop and the server always match.

1. Change `schema.prisma`.
2. Run `npm run db:migrate` on your laptop. Prisma writes the SQL file and applies it.
3. Push to GitHub. The server runs `prisma migrate deploy`, which applies only the new files.

Never edit a migration that has already run. Make a new one.

## 5. Why these functions?

- **`upsert`** in the seed means "update if it exists, otherwise create". Running the seed twice is safe. It also resets the two test accounts to the passwords in `.env`.
- **`bcrypt.hash(password, 12)`** scrambles a password in one direction. If someone steals the table, they don't get the passwords. `12` sets how slow it is; slow is good, because guessing becomes slow too.
- **`globalThis`** in `src/lib/prisma.ts`: in development every save reloads our code. Without this, each reload opens new connections until the database refuses more.
- **`import "server-only"`**: the build fails if browser code imports the file by mistake.

## 6. Check yourself

1. Why do we store `passwordHash` and not `password`?
2. Why is `.env` not on GitHub, but `.env.example` is?
3. You add a column. Which command do you run?

<details>
<summary>Answers</summary>

1. A stolen hash doesn't show the real password.
2. `.env` has real secrets. The example only shows which names are needed.
3. `npm run db:migrate`

</details>
