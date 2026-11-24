import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tasks",
  description: "Plan, complete, and search your daily tasks in MindDock.",
};

export default function TasksLayout({ children }: { children: React.ReactNode }) {
  return children;
}
