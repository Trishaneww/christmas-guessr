"use server";

import { redirect } from "next/navigation";
import { isHostPasswordCorrect, startHostSession } from "@/lib/host-session";

export type HostSignInState = { error: string | null };

export async function signInHost(_previousState: HostSignInState, formData: FormData): Promise<HostSignInState> {
  const password = formData.get("password");
  if (typeof password !== "string" || !isHostPasswordCorrect(password)) {
    return { error: "That password isn't right." };
  }
  await startHostSession();
  redirect("/host");
}
