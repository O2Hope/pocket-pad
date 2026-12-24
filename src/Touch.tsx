import { useEffect, useRef, useState, type PointerEvent } from "react";
import { invoke } from "@tauri-apps/api/core";

type Point = [number, number];
export function pointAt(e: {
  clientX: number;
  clientY: number;
  currentTarget: Element;
}): Point {
  const r = e.currentTarget.getBoundingClientRect();
  const pixel = (offset: number, size: number, count: number) =>
    Math.max(0, Math.min(count - 1, Math.floor((count * offset) / size)));
  return [
    pixel(e.clientX - r.left, r.width, 320),
    pixel(e.clientY - r.top, r.height, 240),
  ];
}

export function Touch({
  active,
  report,
}: {
  active: boolean;
  report: (err: unknown) => void;
}) {
  const [point, setPoint] = useState<Point | null>(null);
  const held = useRef<{ id: number; point: Point } | null>(null);
  function send(point: Point | null) {
    if (active) invoke("touch", { point }).catch(report);
  }
  function end() {
    if (!held.current) return;
    held.current = null;
    setPoint(null);
    send(null);
  }
  useEffect(() => {
    // Renew held touches. The native sender expires them if the webview stalls.
    const timer = window.setInterval(() => {
      if (held.current) send(held.current.point);
    }, 200);
    window.addEventListener("blur", end);
    document.addEventListener("visibilitychange", end);
    return () => {
      clearInterval(timer);
      window.removeEventListener("blur", end);
      document.removeEventListener("visibilitychange", end);
      end();
    };
  }, [active]);
  function move(e: PointerEvent) {
    if (held.current?.id !== e.pointerId) return;
    const next = pointAt(e);
    held.current.point = next;
    setPoint(next);
    send(next);
  }
  function release(e: PointerEvent) {
    if (held.current?.id === e.pointerId) end();
  }
  return (
    <>
      <div
        className="screen stylus"
        role="group"
        aria-label="3DS touch screen"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (held.current || e.button !== 0) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          held.current = { id: e.pointerId, point: pointAt(e) };
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        {point ? (
          <i
            style={{ left: point[0] / 3.2 + "%", top: point[1] / 2.4 + "%" }}
          />
        ) : (
          <strong>Tap, hold or drag</strong>
        )}
      </div>
      <small>
        {active ? "3DS touch" : "Preview only"} ·{" "}
        {point ? "X " + point[0] + "  Y " + point[1] : "320 × 240"}
      </small>
    </>
  );
}
