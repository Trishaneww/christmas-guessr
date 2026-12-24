"use client";

import { useAutoDismiss } from "@/hooks/use-auto-dismiss";

const ERROR_TOAST_MS = 4_000;

export function ErrorToast({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  useAutoDismiss(onDismiss, ERROR_TOAST_MS, message);
  return (
    <div role="status" className="fixed inset-x-4 bottom-6 z-50 mx-auto max-w-[398px]">
      <button
        type="button"
        onClick={onDismiss}
        className="w-full rounded-xl bg-ink px-4 py-3 text-left text-[15px] text-white shadow-[0_8px_24px_rgba(16,24,40,.18)]"
      >
        {message}
      </button>
    </div>
  );
}
