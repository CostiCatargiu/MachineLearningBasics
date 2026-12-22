import type { Metadata } from "next";
import { Dashboard } from "./Dashboard";

export const metadata: Metadata = { title: "Teacher dashboard" };

export default function TeacherPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <Dashboard />
    </div>
  );
}
