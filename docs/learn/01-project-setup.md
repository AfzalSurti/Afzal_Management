# Lesson 1: Project setup

After this lesson you can run the app, say what each file is for, and change the home page yourself.

## 1. How a web app works

1. The **browser** asks for a page, for example `/`.
2. The **server** receives the request and runs our code.
3. If it needs saved data, the server asks the **database**.
4. The server sends the page back, and the browser shows it.

The browser never talks to the database directly. Anyone can inspect and change what runs in their browser, so checks such as "is this person a manager?" must happen on the server.

## 2. The tools

| Tool | What it is | Why we need it |
|---|---|---|
| Node.js | Runs JavaScript outside the browser | Our server code runs on it |
| npm | Installs libraries written by other people | We don't write everything from zero |
| React | Builds screens from small pieces called components | A card or button is written once and reused |
| Next.js | A framework built on React | Adds pages, URLs and server code in one project |
| TypeScript | JavaScript with types | Finds mistakes before the app runs |
| Tailwind CSS | Small style classes such as `p-5` | We style inside the component |
| ESLint | Reads the code and reports likely mistakes | A quick automatic check |

## 3. How the project was created

```bash
npx create-next-app@latest afzal-management --ts --tailwind --eslint --app --src-dir
npm install
```

- `npx` runs a tool without installing it permanently.
- `create-next-app` writes the starter files. The options choose TypeScript, Tailwind, ESLint, the `app` folder for pages, and a `src` folder for our code.
- `npm install` reads `package.json` and downloads the libraries into `node_modules`.

The starter was created in a temporary folder and copied here, because npm package names cannot contain capital letters (`Afzal_Management`).

## 4. The files

| File or folder | Purpose | Do we edit it? |
|---|---|---|
| `src/app/page.tsx` | The home page | Yes |
| `src/app/layout.tsx` | The frame around every page: title, font, `<body>` | Sometimes |
| `src/app/globals.css` | Styles and colours for the whole app | Sometimes |
| `package.json` | Our libraries and commands | When adding a library |
| `package-lock.json` | Exact version of every library | Never by hand |
| `next.config.ts` | Next.js settings | Rarely |
| `tsconfig.json` | TypeScript settings | Rarely |
| `eslint.config.mjs` | ESLint settings | Rarely |
| `.gitignore` | Files Git must not save | Sometimes |
| `AGENTS.md` | Next.js notes for AI coding tools | No |
| `.claude/launch.json` | Tells Claude how to start the app | No |
| `node_modules/` | Downloaded libraries; not on GitHub | Never |
| `.next/` | Build output; not on GitHub | Never |

## 5. Folders become URLs

| File | URL |
|---|---|
| `src/app/page.tsx` | `/` |
| `src/app/login/page.tsx` | `/login` |
| `src/app/(staff)/works/[id]/page.tsx` | `/works/anything` |

- `[id]` means "this part changes". That is how one page shows every work: `/works/abc` and `/works/xyz`.
- A folder in round brackets, like `(staff)`, only groups pages. It is not part of the URL, so `src/app/(staff)/tasks/page.tsx` is `/tasks`.

## 6. Reading our home page

```tsx
const steps = [{ title: "Request", text: "A department describes..." }];
```

A list of objects. This is plain data, separate from how it looks.

```tsx
export default function HomePage() {
  return <main>...</main>;
}
```

A component: a function that returns what to show. The HTML-like code is called **JSX**. `export default` lets Next.js find it.

```tsx
{steps.map((step) => (
  <li key={step.title}>{step.title}</li>
))}
```

- `{ }` inside JSX means "run JavaScript here".
- `.map()` turns every item in the list into one `<li>`.
- `key` gives each item a unique name so React can track it.

### The frame: `layout.tsx`

`page.tsx` is the inside of one page. `layout.tsx` is the frame around many pages. The page arrives as `children`:

```tsx
<html lang="en">
  <body>{children}</body>
</html>
```

We have two frames: `src/app/layout.tsx` around everything, and `src/app/(staff)/layout.tsx`, which adds the menu for people who are logged in.

### The colours: `globals.css`

Every colour has a name that says what it is *for*: `canvas` (background), `ink` (text), `accent` (our green), `bad` (errors). Each name has a light and a dark value, and the computer's setting decides which one is used. Pages only use the names, so changing one line changes the whole app.

In a page you write Tailwind classes such as `text-muted` or `p-4`. Things we repeat everywhere, like buttons, have one short class: `btn btn-primary`.

## 7. Git and GitHub

Git saves the history on your laptop. GitHub keeps a copy online.

```bash
git status                       # what changed?
git add -A                       # choose the changes to save
git commit -m "feat: add page"   # save them with a message
git push                         # send them to GitHub
```

We start messages with a type: `feat` (new feature), `fix` (bug fix), `docs` (documents), `chore` (setup work).

Passwords and keys go in a file called `.env`. Our `.gitignore` blocks it, so it stays off GitHub.

## 8. Try it yourself

1. Run `npm run dev` and open http://localhost:3000.
2. In `src/app/page.tsx`, change the heading text and save. Watch the browser update.
3. Add a fifth object to `steps`. A fifth step appears without any new JSX.
4. Create `src/app/hello/page.tsx` with a small component and open `/hello`.
5. Run `git diff` to see your changes, then `git restore .` to undo the edits. **This permanently discards every uncommitted edit.** It doesn't remove new files, so delete the `hello` folder yourself.

## 9. Check yourself

1. Why can't the browser talk to the database directly?
2. Which file would you create for the URL `/login`?
3. Why is `node_modules` not on GitHub, and how does another person get it?
4. What is the difference between `git commit` and `git push`?

<details>
<summary>Answers</summary>

1. People can change what runs in their browser, so permission checks must happen on the server.
2. `src/app/login/page.tsx`
3. It is large and can be recreated. They run `npm install`, which reads `package.json` and `package-lock.json`.
4. `commit` saves on your laptop; `push` sends saved commits to GitHub.

</details>
