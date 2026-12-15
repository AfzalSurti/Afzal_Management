import "server-only";
import { readFile } from "node:fs/promises";
import { pathOf } from "@/lib/uploads";

// Always sent as a download, so a harmful file never opens inside our site.
export async function downloadResponse(file: {
  fileName: string;
  storedName: string;
}) {
  const content = await readFile(pathOf(file.storedName)).catch(() => null);
  if (!content) return new Response("File not found", { status: 404 });

  // Header values must be plain characters, so other letters are encoded.
  const name = encodeURIComponent(file.fileName).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16)}`,
  );
  return new Response(new Uint8Array(content), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${name}`,
      "Cache-Control": "private, no-store",
    },
  });
}
