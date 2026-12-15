"use client"; // dragging happens in the browser

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  useId,
  useOptimistic,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { saveOrder } from "./actions";

export type QueueItem = { id: string; title: string; content: ReactNode };

export function QueueList({
  developerId,
  items,
}: {
  developerId: string;
  items: QueueItem[];
}) {
  const dndId = useId(); // the same id on server and browser
  // Show the new order at once, before the server has answered.
  const [shown, setShown] = useOptimistic(items);
  const [saving, startSaving] = useTransition();
  const [message, setMessage] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const next = arrayMove(
      shown,
      shown.findIndex((item) => item.id === active.id),
      shown.findIndex((item) => item.id === over.id),
    );
    startSaving(async () => {
      setShown(next);
      const result = await saveOrder(
        developerId,
        next.map((item) => item.id),
      );
      setMessage(result.error ?? "Order saved.");
    });
  }

  // What a screen reader says while a task moves.
  const title = (id: UniqueIdentifier) =>
    shown.find((item) => item.id === id)?.title;
  const place = (id?: UniqueIdentifier) =>
    shown.findIndex((item) => item.id === id) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${title(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${title(active.id)} is now at number ${place(over.id)}.` : "",
    onDragEnd: ({ active, over }) =>
      over ? `${title(active.id)} placed at number ${place(over.id)}.` : "",
    onDragCancel: ({ active }) => `${title(active.id)} stays where it was.`,
  };

  return (
    <>
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        accessibility={{ announcements }}
      >
        <SortableContext items={shown} strategy={verticalListSortingStrategy}>
          <ol className="space-y-2">
            {shown.map((item, index) => (
              <Row key={item.id} item={item} number={index + 1} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <p aria-live="polite" className="mt-3 min-h-5 text-sm text-muted">
        {saving ? "Saving…" : message}
      </p>
    </>
  );
}

function Row({ item, number }: { item: QueueItem; number: number }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.id,
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`card relative flex items-center gap-4 p-3 ${isDragging ? "z-10 border-accent shadow-lg" : ""}`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Move ${item.title}`}
        className="flex size-10 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted hover:bg-sunken"
      >
        <svg
          viewBox="0 0 16 16"
          className="size-4 fill-current"
          aria-hidden="true"
        >
          <circle cx="5" cy="3" r="1.5" />
          <circle cx="11" cy="3" r="1.5" />
          <circle cx="5" cy="8" r="1.5" />
          <circle cx="11" cy="8" r="1.5" />
          <circle cx="5" cy="13" r="1.5" />
          <circle cx="11" cy="13" r="1.5" />
        </svg>
      </button>
      <span className="w-7 shrink-0 text-center text-2xl font-semibold text-accent tabular-nums">
        {number}
      </span>
      <div className="min-w-0 flex-1">{item.content}</div>
    </li>
  );
}
