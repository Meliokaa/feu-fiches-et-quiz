import { useEffect, useState } from "react";
import { readJSON, writeJSON } from "./storage";

const RECENT = "recent-docs";
const FAV = "favorite-docs";

export function pushRecent(id: string) {
  const list = readJSON<string[]>(RECENT, []).filter((x) => x !== id);
  writeJSON(RECENT, [id, ...list].slice(0, 8));
}

export function useStoredList(key: "recent" | "favorites") {
  const k = key === "recent" ? RECENT : FAV;
  const [list, setList] = useState<string[]>([]);
  useEffect(() => setList(readJSON<string[]>(k, [])), [k]);
  const toggle = (id: string) => {
    const cur = readJSON<string[]>(k, []);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur];
    writeJSON(k, next);
    setList(next);
  };
  return { list, toggle };
}
