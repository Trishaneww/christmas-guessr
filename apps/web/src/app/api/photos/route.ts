import { del, put } from "@vercel/blob";
import { z } from "zod";
import { generateRandomId, type AddPhotoRequest } from "@which-christmas/shared";
import { INCOMING_PHOTO_PREFIX, STORED_PHOTO_PREFIX } from "@/constants/photos";
import { readHostToken } from "@/lib/host-session";
import { processUploadedPhoto } from "@/lib/photo-processing";
import { sendRoomAdminRequest } from "@/lib/room-admin";

export const maxDuration = 60;

const processPhotoRequestSchema = z.object({ incomingUrl: z.url() });

/**
 * Turns an original the host uploaded straight to Blob into a game photo: re-encodes it without
 * metadata under a random name, deletes the original, and hands the record to the game room.
 */
export async function POST(request: Request) {
  if (!(await readHostToken())) return Response.json({ error: "Sign in as the host first." }, { status: 401 });

  const parsedRequest = processPhotoRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsedRequest.success || !isIncomingBlobUrl(parsedRequest.data.incomingUrl)) {
    return Response.json({ error: "Unknown upload." }, { status: 400 });
  }
  const { incomingUrl } = parsedRequest.data;

  try {
    const originalResponse = await fetch(incomingUrl, { cache: "no-store" });
    if (!originalResponse.ok) throw new Error("The upload could not be read.");
    const { webp, suggestion } = await processUploadedPhoto(Buffer.from(await originalResponse.arrayBuffer()));

    const photoId = generateRandomId(9);
    const storedPhoto = await put(`${STORED_PHOTO_PREFIX}${generateRandomId(18)}.webp`, webp, {
      access: "public",
      contentType: "image/webp",
      addRandomSuffix: false,
      cacheControlMaxAge: 60 * 60 * 24 * 30,
    });

    const addPhotoRequest: AddPhotoRequest = { id: photoId, blobUrl: storedPhoto.url, ...suggestion };
    await sendRoomAdminRequest("POST", "/admin/photos", addPhotoRequest);
    return Response.json({ photoId, suggestion });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Processing failed.";
    return Response.json({ error: message }, { status: 500 });
  } finally {
    await del(incomingUrl).catch(() => undefined);
  }
}

function isIncomingBlobUrl(url: string) {
  const parsedUrl = new URL(url);
  return (
    parsedUrl.protocol === "https:" &&
    parsedUrl.hostname.endsWith(".blob.vercel-storage.com") &&
    parsedUrl.pathname.startsWith(`/${INCOMING_PHOTO_PREFIX}`)
  );
}
