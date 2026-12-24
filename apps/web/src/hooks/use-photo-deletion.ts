"use client";

import { useState } from "react";

export function usePhotoDeletion(photoId: string) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const deletePhoto = async () => {
    setIsDeleting(true);
    setDeleteError(null);
    const response = await fetch(`/api/photos/${encodeURIComponent(photoId)}`, { method: "DELETE" });
    if (!response.ok) {
      const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
      setDeleteError(errorBody?.error ?? "Delete failed.");
    }
    setIsDeleting(false);
  };

  return { deletePhoto, isDeleting, deleteError };
}
