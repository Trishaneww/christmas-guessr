"use client";

import { useCallback, useState } from "react";
import { upload } from "@vercel/blob/client";
import { INCOMING_PHOTO_PREFIX, MAX_PHOTO_BYTES } from "@/constants/photos";

const PARALLEL_UPLOADS = 3;
const MULTIPART_ABOVE_BYTES = 8 * 1024 * 1024;

export type PhotoUpload = {
  id: string;
  fileName: string;
  status: "uploading" | "processing" | "failed";
  error?: string;
};

/**
 * Uploads originals straight from the browser to Blob (they can be far bigger than a Vercel
 * function accepts), then asks the server to re-encode each one. Finished uploads disappear from
 * the queue: the photo itself arrives through the room's next snapshot.
 */
export function usePhotoUploads() {
  const [uploads, setUploads] = useState<PhotoUpload[]>([]);

  const updateUpload = useCallback((uploadId: string, changes: Partial<PhotoUpload> | null) => {
    setUploads((previous) =>
      changes === null
        ? previous.filter((photoUpload) => photoUpload.id !== uploadId)
        : previous.map((photoUpload) => (photoUpload.id === uploadId ? { ...photoUpload, ...changes } : photoUpload)),
    );
  }, []);

  const uploadPhoto = useCallback(
    async (file: File, uploadId: string) => {
      try {
        if (file.size > MAX_PHOTO_BYTES) throw new Error("Over 25 MB.");
        const incoming = await upload(`${INCOMING_PHOTO_PREFIX}original`, file, {
          access: "public",
          handleUploadUrl: "/api/photos/upload",
          multipart: file.size > MULTIPART_ABOVE_BYTES,
        });
        updateUpload(uploadId, { status: "processing" });
        const response = await fetch("/api/photos", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ incomingUrl: incoming.url }),
        });
        if (!response.ok) {
          const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
          throw new Error(errorBody?.error ?? "Processing failed.");
        }
        updateUpload(uploadId, null);
      } catch (error) {
        updateUpload(uploadId, { status: "failed", error: error instanceof Error ? error.message : "Upload failed." });
      }
    },
    [updateUpload],
  );

  const uploadFiles = useCallback(
    async (files: File[]) => {
      const queued = files.map((file) => ({ file, id: crypto.randomUUID() }));
      setUploads((previous) => [
        ...previous,
        ...queued.map(({ file, id }) => ({ id, fileName: file.name, status: "uploading" as const })),
      ]);
      const remaining = [...queued];
      const runWorker = async () => {
        for (let next = remaining.shift(); next; next = remaining.shift()) await uploadPhoto(next.file, next.id);
      };
      await Promise.all(Array.from({ length: PARALLEL_UPLOADS }, runWorker));
    },
    [uploadPhoto],
  );

  const dismissUpload = useCallback((uploadId: string) => updateUpload(uploadId, null), [updateUpload]);

  return { uploads, uploadFiles, dismissUpload };
}
