"use client";

import { useState } from "react";
import type { ClientMessage, HostPhoto } from "@which-christmas/shared";

export function usePhotoReorder(photos: HostPhoto[], send: (message: ClientMessage) => void) {
  const [draggedPhotoId, setDraggedPhotoId] = useState<string | null>(null);

  const dropOnto = (targetPhotoId: string) => {
    if (!draggedPhotoId || draggedPhotoId === targetPhotoId) return;
    const photoIds = photos.map((photo) => photo.id).filter((photoId) => photoId !== draggedPhotoId);
    photoIds.splice(photoIds.indexOf(targetPhotoId), 0, draggedPhotoId);
    send({ type: "reorderPhotos", photoIds });
    setDraggedPhotoId(null);
  };

  return { draggedPhotoId, startDrag: setDraggedPhotoId, endDrag: () => setDraggedPhotoId(null), dropOnto };
}
