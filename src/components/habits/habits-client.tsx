"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { HabitWithMeta } from "./types";

function Row({ h }: { h: HabitWithMeta }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: h.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm ${
        isDragging ? "opacity-90 ring-2 ring-indigo-100" : ""
      }`}
    >
      <button type="button" className="touch-none p-1 text-slate-400" aria-label="Reorder" {...attributes} {...listeners}>
        ⋮⋮
      </button>
      <span className="text-2xl">{h.icon}</span>
      <Link href={`/app/habits/${h.id}`} className="flex-1 min-w-0 font-medium text-slate-900 truncate">
        {h.name}
      </Link>
      <span className="text-xs text-slate-500">{h.currentStreak}🔥</span>
    </li>
  );
}

export function HabitsClient({ initialHabits }: { initialHabits: HabitWithMeta[] }) {
  const [items, setItems] = useState(initialHabits);
  useEffect(() => {
    setItems(initialHabits);
  }, [initialHabits]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = async (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const a = items.findIndex((x) => x.id === active.id);
    const b = items.findIndex((x) => x.id === over.id);
    if (a < 0 || b < 0) return;
    const next = arrayMove(items, a, b);
    setItems(next);
    await fetch("/api/habits/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: next.map((h, i) => ({ id: h.id, sortOrder: i })) }),
    });
  };

  if (items.length === 0) {
    return (
      <p className="text-slate-500 text-sm">
        No habits yet.{" "}
        <Link href="/app/habits/new" className="text-indigo-600 font-medium">
          Create your first
        </Link>
        .
      </p>
    );
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((h) => h.id)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2">
          {items.map((h) => (
            <Row key={h.id} h={h} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
