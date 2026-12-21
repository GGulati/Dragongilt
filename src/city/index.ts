import type { Scene } from "@babylonjs/core/scene";
import type { Interface } from "../ui";
import { renderer } from "./render";
import { destinations } from "./port";

export function cityView(
  canvas: HTMLCanvasElement,
  scene: Scene,
  ui: Interface,
) {
  const world = renderer(scene);
  let w = 0,
    h = 0,
    portrait = false,
    lastPort = "",
    dirty = true,
    visible = false;
  let pitch = 0,
    yaw = 0,
    zoom = 1,
    scale = 1,
    hover = 0,
    panX = 0,
    panY = 0;
  let lastTap = -Infinity;
  function reset() {
    yaw = portrait ? -0.08 : -0.235;
    pitch = portrait ? 0.86 : 0.59;
    zoom = 1;
    panX = panY = 0;
    dirty = true;
  }
  const clamp = (n: number, min: number, max: number) =>
    Math.max(min, Math.min(max, n));
  function zoomBy(factor: number) {
    zoom = clamp(zoom * factor, 0.78, 3.5);
    dirty = true;
  }
  const active = () => ui.view === "Harbor" && visible;
  const pointers = new Map<number, { x: number; y: number }>();
  let dragged = false;
  let pendingHover: PointerEvent | undefined;
  function pick(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    return world.pick((e.clientX - rect.left) / w, (e.clientY - rect.top) / h);
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!active() || e.button !== 0) return;
    pendingHover = undefined;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragged = pointers.size > 1;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!active()) return;
    const p = pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType === "mouse") {
        pendingHover = e;
      }
      return;
    }
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    dragged = true;
    hover = 0;
    if (pointers.size === 2) {
      const other = [...pointers.values()].find((v) => v !== p)!;
      zoomBy(
        Math.hypot(e.clientX - other.x, e.clientY - other.y) /
          Math.max(1, Math.hypot(p.x - other.x, p.y - other.y)),
      );
    } else if (e.shiftKey || zoom > 1.01) {
      panX = clamp(panX - dx / scale, -13, 13);
      panY = clamp(panY - dy / scale, -12, 12);
    } else {
      yaw -= dx * 0.005;
      pitch = clamp(pitch + dy * 0.003, 0.49, 1.19);
    }
    p.x = e.clientX;
    p.y = e.clientY;
    dirty = true;
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!pointers.delete(e.pointerId) || !active()) return;
    canvas.style.cursor = "grab";
    const id = !dragged && pick(e);
    if (id) ui.open(destinations[id - 1]);
    else if (!dragged) {
      if (e.timeStamp - lastTap < 400) reset();
      lastTap = e.timeStamp;
    }
  });
  canvas.addEventListener("lostpointercapture", (e) =>
    pointers.delete(e.pointerId),
  );
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!active() || e.ctrlKey) return;
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * 0.0014));
    },
    { passive: false },
  );
  window.addEventListener("keydown", (e) => {
    if (!active() || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key.toLowerCase() === "s") ui.open("Settings");
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      yaw += e.key === "ArrowLeft" ? 0.11 : -0.11;
    else if (e.key === "0") reset();
    else if (e.key === "+" || e.key === "=") zoomBy(1.22);
    else if (e.key === "-") zoomBy(1 / 1.22);
    else return;
    dirty = true;
    e.preventDefault();
  });
  return {
    draw(time: number, aerial: boolean) {
      const show = ui.view === "Harbor";
      if (show !== visible) {
        visible = show;
        hover = 0;
        pointers.clear();
        pendingHover = undefined;
        canvas.style.cursor = show ? "grab" : "default";
      }
      if (aerial) {
        const width = canvas.clientWidth,
          height = canvas.clientHeight;
        const tall = width / height < 0.96;
        if (lastPort !== ui.game.port || portrait !== tall) {
          portrait = tall;
          lastPort = ui.game.port;
          world.build(ui.game.port, portrait);
          reset();
        }
        if (w !== width || h !== height || dirty) {
          w = width;
          h = height;
          scale =
            zoom *
            Math.min(w / (portrait ? 18.6 : 29), h / (portrait ? 29 : 22.8));
          world.camera(
            w / scale,
            h / scale,
            panX,
            panY + (portrait ? 0.9 : 0.38),
            yaw,
            pitch,
          );
          dirty = false;
        }
      }
      if (pendingHover && visible) {
        hover = pick(pendingHover);
        canvas.style.cursor = hover ? "pointer" : "grab";
        pendingHover = undefined;
      }
      world.draw(time, aerial, hover);
    },
  };
}
