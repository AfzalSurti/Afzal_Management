// Fills the database with starting data. Run with: npm run db:seed
// Safe to run again: "upsert" updates a row if it exists, or creates it.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient, type Role } from "../src/generated/prisma/client";

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing from .env`);
  return value;
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: required("DIRECT_URL") }),
});

async function saveUser(
  name: string,
  role: Role,
  email: string,
  password: string,
) {
  const passwordHash = await bcrypt.hash(password, 12);
  const data = { name, role, passwordHash, active: true };
  await prisma.user.upsert({
    where: { email },
    update: data,
    create: { email, ...data },
  });
}

async function main() {
  await saveUser(
    "Zulfikar Petiwala",
    "MANAGER",
    required("SEED_MANAGER_EMAIL"),
    required("SEED_MANAGER_PASSWORD"),
  );
  await saveUser(
    "Test Developer",
    "DEVELOPER",
    required("SEED_DEVELOPER_EMAIL"),
    required("SEED_DEVELOPER_PASSWORD"),
  );

  for (const name of ["Accounts", "HR", "Operations", "Sales"]) {
    await prisma.department.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  console.log(
    `Done: ${await prisma.user.count()} users, ${await prisma.department.count()} departments`,
  );
}

main().finally(() => prisma.$disconnect());
