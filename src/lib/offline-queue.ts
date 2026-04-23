const KEY = "habit-offline-queue";

export type PendingCheckin = {
  habitId: string;
  day: string;
  completed: boolean;
  id: string;
};

function load(): PendingCheckin[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const p = JSON.parse(raw) as PendingCheckin[];
    return Array.isArray(p) ? p : [];
  } catch {
    return [];
  }
}

function save(items: PendingCheckin[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
}

export function enqueueCheckin(item: Omit<PendingCheckin, "id">) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const next = [...load(), { ...item, id }];
  save(next);
  return id;
}

export function removePending(id: string) {
  save(load().filter((x) => x.id !== id));
}

export function listPending(): PendingCheckin[] {
  return load();
}

export async function flushQueue(
  sender: (item: Omit<PendingCheckin, "id">) => Promise<boolean>
) {
  const items = load();
  const remain: PendingCheckin[] = [];
  for (const it of items) {
    const { id, ...rest } = it;
    try {
      const ok = await sender(rest);
      if (!ok) remain.push(it);
    } catch {
      remain.push(it);
    }
  }
  save(remain);
  return items.length - remain.length;
}
