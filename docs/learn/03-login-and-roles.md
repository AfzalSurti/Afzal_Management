# Lesson 3: Login and roles

After this lesson you can follow a login from the button to the dashboard, and protect a new page yourself.

## 1. Two different questions

- **Authentication:** who are you? (login)
- **Authorization:** are you allowed to do this? (roles)

## 2. What happens when you press "Log in"

1. `login-form.tsx` (browser) sends the form to the `login` function.
2. `actions.ts` (server) calls `signIn`.
3. `authorize` in `src/auth.ts` finds the user and compares the password with the stored hash.
4. If it matches, **Auth.js** puts an encrypted cookie in the browser. It holds your user id and lasts 8 hours.
5. You go to `/dashboard`. The page reads your role and shows the manager's or the developer's version.

On every later page, the browser sends the cookie back and the server knows who you are.

## 3. Server and browser code

| | Server Component (normal) | Client Component (`"use client"`) |
|---|---|---|
| Runs | On the server | Also in the browser |
| Can read the database | Yes | No |
| Can react to typing and clicks | No | Yes |
| Our example | `(staff)/tasks/page.tsx` | `login-form.tsx` |

`"use server"` at the top of `actions.ts` marks **server actions**: functions a form can call, which run on the server. Anyone can call them, so each one must check its own input and permissions.

## 4. Protecting a page

```tsx
export default async function ReportsPage() {
  const user = await requireRole("MANAGER");
  ...
}
```

`requireRole` is in `src/lib/session.ts`. Not logged in: you go to `/login`. Wrong role: you go to `/dashboard`. When both roles may open a page, we use `requireUser()` instead.

We check in the layout **and** in every page and action, because Next.js does not re-run a layout on every click. Hiding a menu item is not protection; the server check is.

## 5. Why these functions?

- **`useActionState`** gives the form three things: the last answer from the server, the function to call, and `pending` while waiting.
- **`cache`** lets the layout and the page both ask "who is logged in?" with only one database query.
- **`findFirst({ where: { id, active: true } })`** runs on every page load. Switch a user off and they are out at once, even with a valid cookie.
- **`select`** picks only the columns we need, so the password hash never leaves this step.
- **`redirect`** stops the function and sends the person to another page.
- **`zod`** checks that input has the right shape before we use it.

## 6. Small security details

- The error is the same for a wrong email and a wrong password, so nobody can find out which emails exist.
- For an unknown email we still compare against a dummy hash, so the waiting time is the same too.
- After 5 wrong tries for one email from one address, login is blocked for 15 minutes (`src/lib/login-limit.ts`).

## 7. Try it yourself

1. Log in as the developer and open `/reports`. Where do you land, and which line did that?
2. Add `{ label: "Reports", href: "/reports" }` to the developer's menu in `src/app/(staff)/layout.tsx`. Can the developer read the reports now?

<details>
<summary>Answers</summary>

1. On `/dashboard`. The line `await requireRole("MANAGER")` in the reports page did it.
2. No. The link appears, but the page still checks the role. A menu is not protection.

</details>
