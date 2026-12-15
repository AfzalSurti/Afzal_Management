import "server-only";
import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { headers } from "next/headers";
import { z } from "zod";
import { clearFailures, isBlocked, recordFailure } from "@/lib/login-limit";
import { prisma } from "@/lib/prisma";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(72), // bcrypt reads only the first 72 bytes
});

// Compared when the email is unknown, so both cases take the same time
// and nobody can use the delay to find out which emails exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export const { auth, signIn, signOut } = NextAuth({
  trustHost: true, // we run behind Nginx, which sets the real host name
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 }, // 8 hours
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      // Return the user = logged in. Return null = refused.
      async authorize(input) {
        const parsed = loginSchema.safeParse(input);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        const ip = (await headers()).get("x-real-ip") ?? "local";
        const limitKey = `${ip}:${email}`;
        if (isBlocked(limitKey)) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        const passwordOk = await bcrypt.compare(
          password,
          user?.passwordHash ?? DUMMY_HASH,
        );

        if (!user || !passwordOk || !user.active) {
          recordFailure(limitKey);
          return null;
        }

        clearFailures(limitKey);
        return { id: user.id };
      },
    }),
  ],
  callbacks: {
    // The cookie holds only the user id. Name and role come from the database.
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
