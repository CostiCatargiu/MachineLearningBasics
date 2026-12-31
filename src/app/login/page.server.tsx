import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-16 md:grid-cols-2">
      <div className="hidden md:block">
        <h1 className="text-4xl font-bold tracking-tight">
          Keep your progress <span className="gradient-text">everywhere</span>.
        </h1>
        <ul className="mt-6 space-y-3 text-foreground/75">
          <li>✓ Your completed lessons, quiz answers and exercise scores are saved.</li>
          <li>✓ Continue on any computer or phone, where you left off.</li>
          <li>✓ Free. We only use your e-mail to sign you in.</li>
        </ul>
        <p className="mt-6 text-sm text-foreground/50">An account is optional. Without one, your progress stays in this browser.</p>
      </div>
      <LoginForm />
    </div>
  );
}
