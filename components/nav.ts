import { BarChart3, Brain, CalendarCheck, ListChecks, Repeat, Settings, type LucideIcon } from "lucide-react";

export const NAV: { href: string; label: string; short?: string; icon: LucideIcon; match: (p: string) => boolean }[] = [
  { href: "/", label: "Hoje", icon: CalendarCheck, match: (p) => p === "/" },
  { href: "/habitos", label: "Hábitos", icon: Repeat, match: (p) => p.startsWith("/habitos") },
  { href: "/tarefas", label: "Tarefas", icon: ListChecks, match: (p) => p.startsWith("/tarefas") },
  { href: "/foco", label: "Foco", icon: Brain, match: (p) => p.startsWith("/foco") },
  { href: "/estatisticas", label: "Estatísticas", short: "Números", icon: BarChart3, match: (p) => p.startsWith("/estatisticas") },
  { href: "/ajustes", label: "Ajustes", icon: Settings, match: (p) => p.startsWith("/ajustes") || p.startsWith("/categorias") },
];
