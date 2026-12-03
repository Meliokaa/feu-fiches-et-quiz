import { BookOpen, ClipboardList, HeartPulse, Landmark, Map } from "lucide-react";

const icons = { landmark: Landmark, map: Map, clipboard: ClipboardList, heart: HeartPulse } as const;

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = (icons as Record<string, typeof BookOpen>)[name] ?? BookOpen;
  return <Icon className={className} aria-hidden />;
}
