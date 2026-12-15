import "server-only"; // build error if browser code ever imports this file
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is missing from .env");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

// In development, every save reloads our code. Keeping the client on
// "globalThis" stops each reload from opening new database connections.
const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createClient>;
};

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
