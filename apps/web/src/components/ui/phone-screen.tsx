import type { ReactNode } from "react";

export function PhoneScreen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className={`mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-white ${className ?? ""}`}>
      {children}
    </main>
  );
}
