"use server";

import bcrypt from "bcryptjs";
import { refresh } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { Role } from "@/generated/prisma/enums";
import {
  newPassword,
  parseForm,
  requiredText,
  type FormState,
} from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

// P2002 is the database saying "this value must be unique".
const isDuplicate = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002";

export async function addUser(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireRole("MANAGER");
  const { data, problem } = parseForm(
    z.object({
      name: requiredText(100),
      email: z
        .string()
        .trim()
        .toLowerCase()
        .pipe(z.email("Please enter a valid email.")),
      role: z.enum(Role, "Please choose one."),
      password: newPassword,
    }),
    formData,
  );
  if (problem) return problem;

  const { password, ...values } = data;
  try {
    await prisma.user.create({
      data: { ...values, passwordHash: await bcrypt.hash(password, 12) },
    });
  } catch (error) {
    if (!isDuplicate(error)) throw error;
    return {
      error: "Please correct the marked fields.",
      fields: { email: "Someone already uses this email." },
    };
  }
  refresh();
  return {
    ok: `${data.name} can log in now. Give them the password privately.`,
  };
}

export async function toggleUser(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const manager = await requireRole("MANAGER");
  const id = String(formData.get("id"));
  // This also means there is always at least one active manager left.
  if (id === manager.id)
    return { error: "You can't switch off your own account." };

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return { error: "This person was not found." };
  await prisma.user.update({ where: { id }, data: { active: !user.active } });
  refresh();
  return {};
}

export async function resetPassword(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireRole("MANAGER");
  const { data, problem } = parseForm(
    z.object({ id: requiredText(50), password: newPassword }),
    formData,
  );
  if (problem) return problem;

  const changed = await prisma.user.updateMany({
    where: { id: data.id },
    data: { passwordHash: await bcrypt.hash(data.password, 12) },
  });
  if (!changed.count) return { error: "This person was not found." };
  return { ok: "New password saved. Give it to them privately." };
}

export async function addDepartment(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireRole("MANAGER");
  const { data, problem } = parseForm(
    z.object({ name: requiredText(80) }),
    formData,
  );
  if (problem) return problem;
  try {
    await prisma.department.create({ data });
  } catch (error) {
    if (!isDuplicate(error)) throw error;
    return { error: "This department already exists." };
  }
  refresh();
  return { ok: `${data.name} added.` };
}

export async function editDepartment(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireRole("MANAGER");
  const { data, problem } = parseForm(
    z.object({
      id: requiredText(50),
      name: requiredText(80),
      intent: z.enum(["rename", "delete"]),
    }),
    formData,
  );
  if (problem) return problem;

  if (data.intent === "delete") {
    // Only empty departments, so old requests keep their department name.
    const deleted = await prisma.department.deleteMany({
      where: { id: data.id, links: { none: {} } },
    });
    if (!deleted.count)
      return { error: "It has request links, so it can't be deleted." };
  } else {
    try {
      await prisma.department.updateMany({
        where: { id: data.id },
        data: { name: data.name },
      });
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      return { error: "This department already exists." };
    }
  }
  refresh();
  return data.intent === "rename" ? { ok: "Saved." } : {};
}
