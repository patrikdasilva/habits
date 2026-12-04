// Importação de um pacote de hábitos (JSON). Só acrescenta: nada é apagado nem sobrescrito.
import { normalizeCategory, normalizeHabit } from "./validate";
import type { HabitInput } from "./types";

export interface ImportPack {
  categories: { name: string; color: string; icon: string }[];
  habits: { category: string; input: HabitInput }[];
}

export function parseHabitPack(text: string, today: string): ImportPack {
  let raw: { app?: unknown; kind?: unknown; categories?: unknown; habits?: unknown };
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("O arquivo não é um JSON válido.");
  }
  if (raw?.app !== "habitos" || raw.kind !== "habit-pack" || !Array.isArray(raw.habits)) throw new Error("Este arquivo não é um pacote de hábitos.");
  if (raw.habits.length > 100) throw new Error("Pacote grande demais (máximo de 100 hábitos).");
  const categories = (Array.isArray(raw.categories) ? raw.categories.slice(0, 40) : []).map(normalizeCategory);
  const habits = raw.habits.map((h) => ({
    category: typeof h?.category === "string" ? h.category.trim() : "",
    input: normalizeHabit({ ...h, id: undefined, category_id: null }, today),
  }));
  return { categories, habits };
}
