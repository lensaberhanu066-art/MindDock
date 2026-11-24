import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Notes",
  description: "Capture, search, and refine project ideas and notes in MindDock.",
};

export default function NotesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
