import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to MindDock to access your tasks, diary, and notes.",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
