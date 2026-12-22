import type { Metadata } from "next";
import { AccountView } from "./AccountView";

export const metadata: Metadata = { title: "My progress" };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <AccountView />
    </div>
  );
}
