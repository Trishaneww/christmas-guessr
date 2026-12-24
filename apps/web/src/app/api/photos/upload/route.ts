import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { readHostToken } from "@/lib/host-session";
import { ACCEPTED_PHOTO_TYPES, INCOMING_PHOTO_PREFIX, MAX_PHOTO_BYTES } from "@/constants/photos";

export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const uploadResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!(await readHostToken())) throw new Error("Sign in as the host first.");
        if (!pathname.startsWith(INCOMING_PHOTO_PREFIX)) throw new Error("Unexpected upload path.");
        return {
          allowedContentTypes: ACCEPTED_PHOTO_TYPES,
          maximumSizeInBytes: MAX_PHOTO_BYTES,
          addRandomSuffix: true,
        };
      },
    });
    return Response.json(uploadResponse);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed.";
    return Response.json({ error: message }, { status: 400 });
  }
}
