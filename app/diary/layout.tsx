import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Diary",
  description: "Write, search, and revisit personal diary entries in MindDock.",
};

export default function DiaryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
