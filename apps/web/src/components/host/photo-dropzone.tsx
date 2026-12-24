"use client";

import { useState } from "react";
import { ACCEPTED_PHOTO_TYPES } from "@/constants/photos";

export function PhotoDropzone({ onFiles }: { onFiles: (files: File[]) => void }) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  return (
    <label
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={(event) => {
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        setIsDraggingOver(false);
        onFiles([...event.dataTransfer.files]);
      }}
      className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed px-6 py-10 text-center ${
        isDraggingOver ? "border-christmas bg-christmas-tint" : "border-line bg-panel"
      }`}
    >
      <span className="text-base font-medium">Drop photos here, or click to choose</span>
      <span className="text-sm text-muted-foreground">JPEG, PNG, HEIC or WebP, up to 25 MB each. Location and date are removed.</span>
      <input
        type="file"
        multiple
        accept={ACCEPTED_PHOTO_TYPES.join(",")}
        className="sr-only"
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />
    </label>
  );
}
