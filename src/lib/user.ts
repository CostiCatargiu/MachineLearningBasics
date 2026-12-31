"use client";

import { STATIC_SITE } from "@/lib/site";
import { useSyncExternalStore } from "react";

export type User = { id: number; email: string; name: string; role: "student" | "teacher" };
type State = { status: "loading" | "anonymous" | "signed-in"; user: User | null };

let state: State = { status: "loading", user: null };
const listeners = new Set<() => void>();
let started = false;
const signInListeners = new Set<(u: User) => void>();

function set(next: State) {
  const wasSignedIn = state.user?.id;
  state = next;
  listeners.forEach((l) => l());
  if (next.user && next.user.id !== wasSignedIn) signInListeners.forEach((l) => l(next.user!));
}

export async function refreshUser() {
  if (STATIC_SITE) return set({ status: "anonymous", user: null });
  try {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    const { user } = (await res.json()) as { user: User | null };
    set(user ? { status: "signed-in", user } : { status: "anonymous", user: null });
  } catch {
    set({ status: "anonymous", user: null });
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!started) {
    started = true;
    void refreshUser();
  }
  return () => {
    listeners.delete(cb);
  };
}

const serverState: State = { status: "loading", user: null };

export function useUser() {
  return useSyncExternalStore(subscribe, () => state, () => serverState);
}

export function currentUser() {
  return state.user;
}

/** Called every time a user signs in (or is found signed in on page load). */
export function onSignIn(cb: (u: User) => void) {
  signInListeners.add(cb);
  return () => {
    signInListeners.delete(cb);
  };
}

export async function signIn(email: string, password: string) {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Could not sign in.");
  set({ status: "signed-in", user: data.user });
  return data.user as User;
}

export async function register(input: { name: string; email: string; password: string; classCode: string }) {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Could not create the account.");
  set({ status: "signed-in", user: data.user });
  return data.user as User;
}

export async function signOut() {
  await fetch("/api/auth/logout", { method: "POST" });
  set({ status: "anonymous", user: null });
}
