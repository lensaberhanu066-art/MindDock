import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a MindDock account to organize tasks, diary entries, and notes.",
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
