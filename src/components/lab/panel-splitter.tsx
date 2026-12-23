import { useEffect, useRef } from "react";
import "./panel-splitter.css";

export function PanelSplitter({
  horizontal = false,
  lang,
  embedded = false,
}: {
  horizontal?: boolean;
  lang: string;
  embedded?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const label = horizontal
    ? lang === "es"
      ? "Altura del modelo"
      : lang === "zh"
        ? "模型高度"
        : "Model height"
    : lang === "es"
      ? "Ancho de la guía"
      : lang === "zh"
        ? "讲解栏宽度"
        : "Guide width";
  const hint =
    lang === "es"
      ? "Arrastra o usa las flechas. Doble clic para restablecer."
      : lang === "zh"
        ? "拖动或用方向键调整，双击恢复默认大小"
        : "Drag or use arrow keys to resize. Double-click to reset.";
  useEffect(() => {
    const el = ref.current,
      root = el?.parentElement;
    if (!el || !root) return;
    const prop = horizontal ? "--model-height" : "--guide-width";
    const key = "geolens:" + prop;
    let preference = 0;
    try {
      const n = Number(localStorage.getItem(key));
      if (Number.isFinite(n) && n > 0) preference = n;
    } catch {
      /* Storage is optional. */
    }
    let min = 0,
      max = 0,
      size = 0,
      initial = 0;
    let drag: { id: number; start: number; value: number } | undefined;
    const render = (value: number) => {
      size = Math.max(min, Math.min(max, Math.round(value)));
      root.style.setProperty(prop, size + "px");
      el.setAttribute("aria-valuenow", String(size));
      el.setAttribute("aria-valuetext", size + " px");
    };
    let previousSpace = 0;
    const measure = () => {
      const space = horizontal ? window.innerHeight : root.clientWidth;
      // Widening a diagram can change the height of its container during the drag.
      if (previousSpace === space) return;
      previousSpace = space;
      min = horizontal ? 155 : 340;
      max = Math.max(
        min,
        Math.floor(
          horizontal ? Math.min(420, space * 0.48) : Math.min(720, space * 0.48, space - 710),
        ),
      );
      initial = Math.min(horizontal ? 315 : 555, space * 0.32);
      el.setAttribute("aria-valuemin", String(min));
      el.setAttribute("aria-valuemax", String(max));
      render(drag ? size : preference || initial);
    };
    function persist(reset = false) {
      preference = reset ? 0 : size;
      try {
        if (reset) localStorage.removeItem(key);
        else localStorage.setItem(key, String(size));
      } catch {
        /* Keep resizing in memory. */
      }
    }
    const pos = (e: PointerEvent) => (horizontal ? e.clientY : -e.clientX);
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary) return;
      el.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, start: pos(e), value: size };
      el.dataset.dragging = "true";
    };
    const move = (e: PointerEvent) => {
      if (drag?.id === e.pointerId) render(drag.value + pos(e) - drag.start);
    };
    const finish = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      if (e.type === "pointerup") move(e);
      if (size !== drag.value) persist();
      drag = undefined;
      delete el.dataset.dragging;
    };
    const reset = () => {
      render(initial);
      persist(true);
    };
    const keyboard = (e: KeyboardEvent) => {
      const more = horizontal ? "ArrowDown" : "ArrowLeft",
        less = horizontal ? "ArrowUp" : "ArrowRight";
      if (![more, less, "Home", "End", "Enter"].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Enter") {
        reset();
        return;
      }
      const step = e.shiftKey ? 48 : 16;
      render(
        e.key === "Home" ? min : e.key === "End" ? max : size + (e.key === more ? step : -step),
      );
      persist();
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (!horizontal) observer.observe(root);
    window.addEventListener("resize", measure);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", finish);
    el.addEventListener("lostpointercapture", finish);
    el.addEventListener("dblclick", reset);
    el.addEventListener("keydown", keyboard);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", finish);
      el.removeEventListener("lostpointercapture", finish);
      el.removeEventListener("dblclick", reset);
      el.removeEventListener("keydown", keyboard);
      root.style.removeProperty(prop);
    };
  }, [horizontal]);
  return (
    <div
      ref={ref}
      role="separator"
      tabIndex={0}
      aria-orientation={horizontal ? "horizontal" : "vertical"}
      aria-label={label}
      title={hint}
      className="lab-split"
      data-embedded={embedded}
    />
  );
}
