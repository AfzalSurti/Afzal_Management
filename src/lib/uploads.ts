import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Files live outside "public", so nobody can open one without our check.
const FOLDER = path.resolve(
  /* turbopackIgnore: true */ process.env.UPLOAD_DIR ?? "uploads",
);

export const MAX_FILES = 5;
export const MAX_TOTAL_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set(
  "pdf doc docx xls xlsx csv ppt pptx txt png jpg jpeg webp zip".split(" "),
);

export const pathOf = (storedName: string) => path.join(FOLDER, storedName);

const extensionOf = (name: string) =>
  name.split(".").pop()?.toLowerCase() ?? "";

// An empty file input still sends one empty "file", so we skip those.
export const filesFrom = (formData: FormData) =>
  formData
    .getAll("files")
    .filter((file): file is File => file instanceof File && file.size > 0);

export function checkFiles(files: File[]) {
  if (files.length > MAX_FILES) return `Attach at most ${MAX_FILES} files.`;
  if (files.reduce((sum, file) => sum + file.size, 0) > MAX_TOTAL_BYTES) {
    return "The files together are larger than 10 MB.";
  }
  const wrong = files.find((file) => !ALLOWED.has(extensionOf(file.name)));
  if (wrong) return `"${wrong.name}" is a file type we don't accept.`;
  return null;
}

export async function saveFiles(files: File[]) {
  await mkdir(FOLDER, { recursive: true });
  const saved: { fileName: string; storedName: string; size: number }[] = [];
  for (const file of files) {
    // Never use the visitor's file name on disk: it could contain "../".
    const storedName = `${randomUUID()}.${extensionOf(file.name)}`;
    await writeFile(pathOf(storedName), Buffer.from(await file.arrayBuffer()));
    saved.push({
      fileName: file.name.slice(0, 200),
      storedName,
      size: file.size,
    });
  }
  return saved;
}

export async function removeFiles(files: { storedName: string }[]) {
  await Promise.all(
    files.map((f) => rm(pathOf(f.storedName), { force: true })),
  );
}
