import { Suspense } from "react";
import type { Metadata } from "next";
import { HostConsole } from "@/components/host/host-console";
import { HostSignInForm } from "@/components/host/host-sign-in-form";
import { readHostToken } from "@/lib/host-session";

export const metadata: Metadata = { title: "Host · Which Christmas?" };

export default function HostPage() {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Loading…</p>}>
      <HostEntry />
    </Suspense>
  );
}

async function HostEntry() {
  const hostToken = await readHostToken();
  return hostToken ? <HostConsole hostToken={hostToken} /> : <HostSignInForm />;
}
