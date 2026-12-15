"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { newPassword, parseForm, type FormState } from "@/lib/form";
import { clearFailures, isBlocked, recordFailure } from "@/lib/login-limit";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function changePassword(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const { data, problem } = parseForm(
    z
      .object({
        current: z.string().min(1).max(72),
        password: newPassword,
        repeat: z.string(),
      })
      .refine((value) => value.password === value.repeat, {
        path: ["repeat"],
        message: "The two new passwords are different.",
      }),
    formData,
  );
  if (problem) return problem;

  const limitKey = `password:${user.id}`;
  if (isBlocked(limitKey))
    return { error: "Too many wrong tries. Wait 15 minutes." };

  const { passwordHash } = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!(await bcrypt.compare(data.current, passwordHash))) {
    recordFailure(limitKey);
    return {
      error: "Please correct the marked fields.",
      fields: { current: "This is not your current password." },
    };
  }
  clearFailures(limitKey);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(data.password, 12) },
  });
  return { ok: "Your password was changed." };
}
