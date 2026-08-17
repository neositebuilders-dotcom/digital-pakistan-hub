/**
 * Uploads a file to Convex storage and returns its storageId.
 * The generateUploadUrl function is a Convex mutation (api.files.generateUploadUrl).
 */
export async function uploadFile(
  file: File,
  generateUploadUrl: () => Promise<string>,
): Promise<string> {
  const url = await generateUploadUrl();
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
    },
    body: file,
  });
  if (!response.ok) {
    throw new Error(`Upload failed (${response.status})`);
  }
  const result = (await response.json()) as { storageId?: string };
  if (!result.storageId) throw new Error("Upload failed: no storageId returned");
  return result.storageId;
}

export function readableFileError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}
