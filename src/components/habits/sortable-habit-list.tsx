"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useState } from "react";
import type { HabitWithMeta } from "./types";

function Row({
  h,
  done,
  onToggle,
}: {
  h: HabitWithMeta;
  done: boolean;
  onToggle: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: h.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 rounded-2xl border border-slate-100 p-3 bg-white shadow-sm ${
        isDragging ? "opacity-90 z-20 shadow-md ring-2 ring-indigo-100" : ""
      }`}
    >
      <button
        type="button"
        className="touch-none p-1 text-slate-400 -ml-1"
        aria-label="Drag to reorder"
        {...attributes}
        {...listeners}
      >
        ⋮⋮
      </button>
      <span className="text-2xl" aria-hidden>
        {h.icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-slate-900 truncate">{h.name}</p>
        <p className="text-xs text-slate-500">
          Streak {h.currentStreak} · Best {h.longestStreak}
        </p>
      </div>
      <button
        type="button"
        onClick={onToggle}
        className={`h-10 min-w-[4.5rem] rounded-xl border-2 text-sm font-medium transition ${
          done ? "border-transparent text-white" : "border-slate-200 bg-white text-slate-700"
        }`}
        style={done ? { backgroundColor: h.color, borderColor: h.color } : undefined}
      >
        {done ? "Done" : "Do"}
      </button>
    </li>
  );
}

type Props = {
  habits: HabitWithMeta[];
  isDone: (h: HabitWithMeta) => boolean;
  onToggle: (h: HabitWithMeta) => void;
  onReorder: () => void;
};

export function SortableHabitList({ habits, isDone, onToggle, onReorder }: Props) {
  const [items, setItems] = useState(habits);
  useEffect(() => {
    setItems(habits);
  }, [habits]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = async (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((x) => x.id === active.id);
    const newIndex = items.findIndex((x) => x.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const next = arrayMove(items, oldIndex, newIndex);
    setItems(next);
    const r = await fetch("/api/habits/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order: next.map((h, i) => ({ id: h.id, sortOrder: i })),
      }),
    });
    if (r.ok) onReorder();
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((h) => h.id)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2">
          {items.map((h) => (
            <Row key={h.id} h={h} done={isDone(h)} onToggle={() => onToggle(h)} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
