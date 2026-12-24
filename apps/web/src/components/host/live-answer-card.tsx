import { type HostSnapshot } from "@which-christmas/shared";
import { formatPhotoSender, formatPinLabel } from "@/lib/formatters";

export function LiveAnswerCard({ snapshot }: { snapshot: HostSnapshot }) {
  const round = snapshot.round;
  const photo = round ? snapshot.photos.find((candidate) => candidate.id === round.photoId) : undefined;
  if (!round || !photo) return null;

  return (
    <section aria-label="Current photo and answer" className="flex flex-col gap-5 rounded-xl border bg-white p-4 shadow-xs sm:flex-row">
      <img src={photo.blobUrl} alt="Current photo" className="aspect-[4/3] w-full rounded-lg object-cover sm:w-56" />
      <dl className="m-0 grid grid-cols-[auto_1fr] content-center gap-x-6 gap-y-2.5 text-[15px]">
        <dt className="text-muted-foreground">Year</dt>
        <dd className="m-0 font-medium tabular-nums">{photo.year}</dd>
        <dt className="text-muted-foreground">Place</dt>
        <dd className="m-0 font-medium">
          {photo.placeLabel}{" "}
          <span className="font-normal text-muted-foreground tabular-nums">{photo.pin ? `· ${formatPinLabel(photo.pin)}` : ""}</span>
        </dd>
        <dt className="text-muted-foreground">Sent in by</dt>
        <dd className="m-0 font-medium">{formatPhotoSender(photo) ?? "—"}</dd>
      </dl>
    </section>
  );
}
