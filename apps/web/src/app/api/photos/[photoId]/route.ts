import { del } from '@vercel/blob';
import { readHostToken } from '@/lib/host-session';
import { RoomAdminError, sendRoomAdminRequest } from '@/lib/room-admin';

export async function DELETE(
  _request: Request,
  { params }: RouteContext<'/api/photos/[photoId]'>,
) {
  if (!(await readHostToken()))
    return Response.json(
      { error: 'Sign in as the host first.' },
      { status: 401 },
    );
  const { photoId } = await params;

  try {
    const { blobUrl } = await sendRoomAdminRequest<{ blobUrl: string }>(
      'DELETE',
      `/admin/photos/${encodeURIComponent(photoId)}`,
    );
    await del(blobUrl).catch(() => undefined);
    return Response.json({ ok: true });
  } catch (error) {
    const status = error instanceof RoomAdminError ? error.status : 500;
    const message = error instanceof Error ? error.message : 'Delete failed.';
    return Response.json({ error: message }, { status });
  }
}
