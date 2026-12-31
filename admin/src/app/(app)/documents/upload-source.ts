import { api } from "@/lib/api";

// The API's own limit for a document upload (UploadLimits.DocumentRequestBytes, 10 MB plus the multipart overhead),
// checked here so a 12 MB file is refused at the point of choosing it rather than by a 413 with no field to blame.
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Stores a document's PDF and answers its file id, or why not: a key of the "document" messages, or the API's own words.
export async function uploadSource(file: File, path = "documents/files"): Promise<{ id: string } | { problem: "fileNotPdf" | "fileTooBig" } | { message?: string | null }> {
  if (file.type !== "application/pdf") return { problem: "fileNotPdf" };
  if (file.size > MAX_UPLOAD_BYTES) return { problem: "fileTooBig" };
  const data = new FormData();
  data.append("file", file);
  const stored = await api.upload<{ id: string }>(path, data);
  return stored.success && stored.data ? { id: stored.data.id } : { message: stored.message };
}
