"use client";

import { useActionState } from "react";
import { signInHost, type HostSignInState } from "@/app/host/actions";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: HostSignInState = { error: null };

export function HostSignInForm() {
  const [state, formAction, isPending] = useActionState(signInHost, initialState);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-6">
      <BrandMark />
      <h1 className="m-0 text-[30px] font-semibold tracking-[-0.03em]">
        Host sign in. <span className="font-medium text-faint">Players don&apos;t need this.</span>
      </h1>
      <form action={formAction} className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="host-password">Host password</Label>
          <Input id="host-password" name="password" type="password" required autoFocus autoComplete="current-password" />
        </div>
        {state.error && <p className="m-0 text-sm text-christmas-dark">{state.error}</p>}
        <Button type="submit" disabled={isPending}>
          {isPending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </main>
  );
}
