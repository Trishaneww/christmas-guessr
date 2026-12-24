"use client";

import { HOUSEHOLD_IDS, HOUSEHOLD_NAMES, PLAYER_BY_ID, type ClientMessage, type HostSnapshot } from "@which-christmas/shared";
import { usePhotoReorder } from "@/hooks/use-photo-reorder";
import { usePhotoUploads } from "@/hooks/use-photo-uploads";
import { Button } from "@/components/ui/button";
import { PhotoCard } from "./photo-card";
import { PhotoDropzone } from "./photo-dropzone";

type PhotosViewProps = { snapshot: HostSnapshot; send: (message: ClientMessage) => void };

export function PhotosView({ snapshot, send }: PhotosViewProps) {
  const { uploads, uploadFiles, dismissUpload } = usePhotoUploads();
  const { draggedPhotoId, startDrag, endDrag, dropOnto } = usePhotoReorder(snapshot.photos, send);
  const completeCount = snapshot.photos.filter((photo) => photo.isComplete).length;
  const isLocked = snapshot.phase !== "lobby";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="m-0 text-[30px] font-semibold tracking-[-0.03em]">
          Photos. <span className="font-medium text-faint">{completeCount} of {snapshot.photos.length} ready to play.</span>
        </h1>
        <Button variant="outline" onClick={() => send({ type: "shufflePhotos" })} disabled={isLocked || snapshot.photos.length < 2}>
          Shuffle order
        </Button>
      </div>

      <PhotoDropzone onFiles={uploadFiles} />

      {uploads.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-1 p-0" aria-label="Uploads in progress">
          {uploads.map((photoUpload) => (
            <li key={photoUpload.id} className="flex items-center justify-between rounded-lg border bg-white px-3 py-2 text-sm">
              <span className="truncate">{photoUpload.fileName}</span>
              <span className={photoUpload.status === "failed" ? "text-christmas-dark" : "text-muted-foreground"}>
                {photoUpload.status === "uploading" && "Uploading…"}
                {photoUpload.status === "processing" && "Cleaning and resizing…"}
                {photoUpload.status === "failed" && (
                  <span className="flex items-center gap-2">
                    {photoUpload.error}
                    <Button variant="ghost" size="xs" onClick={() => dismissUpload(photoUpload.id)}>
                      Dismiss
                    </Button>
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      <section aria-label="Photos per household" className="flex flex-wrap gap-2">
        {HOUSEHOLD_IDS.map((householdId) => {
          const photoCount = snapshot.photos.filter(
            (photo) => photo.submitterPlayerId && PLAYER_BY_ID.get(photo.submitterPlayerId)?.household === householdId,
          ).length;
          return (
            <span key={householdId} className="flex h-8 items-center gap-1.5 rounded-full bg-muted px-3 text-sm text-muted-foreground">
              {HOUSEHOLD_NAMES[householdId]} <span className="font-medium text-ink tabular-nums">{photoCount}</span>
            </span>
          );
        })}
      </section>

      {isLocked && (
        <p className="m-0 text-sm text-muted-foreground">
          The game is running. You can still fix an answer, but order and deletes for photos in the game are locked.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {snapshot.photos.map((photo, index) => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            position={index + 1}
            send={send}
            isDragging={draggedPhotoId === photo.id}
            canReorder={!isLocked}
            onDragStart={() => startDrag(photo.id)}
            onDragEnd={endDrag}
            onDrop={() => dropOnto(photo.id)}
          />
        ))}
      </div>
    </div>
  );
}
