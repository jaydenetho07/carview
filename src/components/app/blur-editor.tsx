"use client";

import { useEffect, useRef, useState } from "react";

export interface EditorBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface DragState {
  index: number;
  mode: "move" | "resize";
  startX: number;
  startY: number;
  orig: EditorBox;
}

const MIN_SIZE = 0.02;
const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

/**
 * Draggable, resizable blur boxes over a photo. The preview blur is CSS;
 * the real blur is burned in server-side with the same normalised boxes.
 */
export function BlurEditor({
  imageUrl,
  boxes,
  onChange,
}: {
  imageUrl: string;
  boxes: EditorBox[];
  onChange: (boxes: EditorBox[]) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);

  useEffect(() => {
    if (!drag) return;

    function onMove(e: PointerEvent) {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || !drag) return;
      const dx = (e.clientX - drag.startX) / rect.width;
      const dy = (e.clientY - drag.startY) / rect.height;
      const next = [...boxes];
      const o = drag.orig;
      if (drag.mode === "move") {
        next[drag.index] = {
          ...o,
          x: clamp(o.x + dx, 0, 1 - o.w),
          y: clamp(o.y + dy, 0, 1 - o.h),
        };
      } else {
        next[drag.index] = {
          ...o,
          w: clamp(o.w + dx, MIN_SIZE, 1 - o.x),
          h: clamp(o.h + dy, MIN_SIZE, 1 - o.y),
        };
      }
      onChange(next);
    }

    function onUp() {
      setDrag(null);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [drag, boxes, onChange]);

  function addBox() {
    onChange([...boxes, { x: 0.4, y: 0.6, w: 0.2, h: 0.08 }]);
  }

  function removeBox(index: number) {
    onChange(boxes.filter((_, i) => i !== index));
  }

  return (
    <div>
      <div
        ref={containerRef}
        className="relative select-none overflow-hidden rounded-lg"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt="Uploaded car photo"
          className="block w-full"
          draggable={false}
        />
        {boxes.map((box, i) => (
          <div
            key={i}
            className="absolute cursor-move border-2 border-accent bg-white/10 backdrop-blur-md"
            style={{
              left: `${box.x * 100}%`,
              top: `${box.y * 100}%`,
              width: `${box.w * 100}%`,
              height: `${box.h * 100}%`,
            }}
            onPointerDown={(e) => {
              e.preventDefault();
              setDrag({
                index: i,
                mode: "move",
                startX: e.clientX,
                startY: e.clientY,
                orig: box,
              });
            }}
          >
            <button
              type="button"
              aria-label="Remove blur box"
              className="absolute -right-2.5 -top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-bold text-white"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => removeBox(i)}
            >
              x
            </button>
            <div
              aria-label="Resize blur box"
              className="absolute -bottom-1.5 -right-1.5 h-4 w-4 cursor-nwse-resize rounded-sm bg-accent"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDrag({
                  index: i,
                  mode: "resize",
                  startX: e.clientX,
                  startY: e.clientY,
                  orig: box,
                });
              }}
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={addBox}
        className="mt-2 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-secondary transition hover:text-primary"
      >
        + Add blur box
      </button>
    </div>
  );
}
