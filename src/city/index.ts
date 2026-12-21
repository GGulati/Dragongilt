import type { Scene } from "@babylonjs/core/scene";
import { date, holdLabel, money, rations, goats } from "../game";
import { localWork } from "../quests";
import { paths } from "../paint";
import { courts } from "../region";
import type { Interface, View } from "../ui";
import { renderer } from "./render";
import type { Site } from "./port";
import "./style.css";

const extra = {
  Bank: "M12 2A10 10 0 1 0 12.001 2M9 17V7h3a3 3 0 1 1 0 6H9m3 0 4 4",
  reset: "M3 10V3h7m4 0h7v7m0 4v7h-7m-4 0H3v-7M12 9l3 3-3 3-3-3z",
  minus: "M5 12h14",
  plus: "M5 12h14m-7-7v14",
  eye: "M2 12Q12 -2 22 12Q12 26 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  back: "M10 5l-7 7 7 7m-7-7h18",
  compass: "M12 2A10 10 0 1 0 12.001 2M17 7l-3 7-7 3 3-7zM10 10l4 4",
};
function icon(key: keyof typeof paths | keyof typeof extra) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
    { ...paths, ...extra }[key] +
    '"/></svg>'
  );
}
const signs = {
  Court: "court",
  Market: "market",
  Tavern: "tavern",
  Warehouse: "warehouse",
  Bank: "Bank",
} as const;

export function cityView(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  scene: Scene,
  ui: Interface,
) {
  const world = renderer(scene);
  const g = ui.game;
  root.innerHTML = `
    <header>
      <div class="place"><img src="./crest.svg" alt="Dragongilt"><div><strong></strong><small></small></div></div>
      <div class="stock"></div>
      <div class="actions"><button data-panel="Settings" aria-label="Settings">${icon("settings")}</button>
      <a href="./" title="Return to the main game">${icon("back")} Exit demo</a></div>
    </header>
    <nav aria-label="City buildings"></nav>
    <aside aria-label="Camera controls">
      <button data-act="plus" aria-label="Zoom in">${icon("plus")}</button>
      <button data-act="minus" aria-label="Zoom out">${icon("minus")}</button>
      <button data-act="reset" aria-label="Reset view">${icon("reset")}</button>
      <button data-act="labels" aria-label="Show landmarks" aria-pressed="true">${icon("eye")}</button>
    </aside>
    <footer>
      <span class="tip">Drag to rotate</span>
      <button data-panel="Dragon"><i></i>Asha</button>
      <button data-panel="Cargo">${icon("cargo")}Cargo</button>
      <button data-panel="Journal">${icon("journal")}Journal</button>
      <button data-panel="Atlas">${icon("compass")}Atlas</button>
    </footer>
    <div class="warning" role="status">Autosave unavailable</div>`;
  const nav = root.querySelector("nav")!;
  const eye = root.querySelector<HTMLButtonElement>('[data-act="labels"]')!;
  const control = (act: string) =>
    root.querySelector<HTMLButtonElement>('[data-act="' + act + '"]')!;
  const plus = control("plus"),
    minus = control("minus");
  const open = (view: View) => {
    hover = 0;
    ui.open(view);
    canvas.focus();
  };
  root
    .querySelectorAll<HTMLButtonElement>("[data-panel]")
    .forEach((b) => (b.onclick = () => open(b.dataset.panel as View)));
  let w = 0,
    h = 0,
    portrait = false,
    lastPort = "",
    sites: Site[] = [],
    lastInfo = "";
  let pitch = 0,
    yaw = 0,
    zoom = 1,
    scale = 1,
    hover = 0,
    labels = true,
    dirty = true;
  let panX = 0,
    panY = 0;
  function reset() {
    yaw = portrait ? -0.084 : -0.255;
    pitch = portrait ? 0.856 : 0.618;
    zoom = 1;
    panX = panY = 0;
    dirty = true;
  }
  function zoomBy(factor: number) {
    zoom = Math.max(0.8, Math.min(2.35, zoom * factor));
    dirty = true;
  }
  plus.onclick = () => zoomBy(1.22);
  minus.onclick = () => zoomBy(1 / 1.22);
  control("reset").onclick = reset;
  eye.onclick = () => {
    labels = !labels;
    eye.setAttribute("aria-pressed", String(labels));
    nav.hidden = !labels;
    hover = 0;
    dirty = true;
  };
  const clamp = (n: number, min: number, max: number) =>
    Math.max(min, Math.min(max, n));
  function arrange() {
    const cityHeight =
      portrait && w <= 715 && h > 520
        ? (h - 244) / 21.5
        : h / (portrait ? 27 : 22.8);
    scale = zoom * Math.min(w / (portrait ? 17.8 : 28), cityHeight);
    world.camera(
      w / scale,
      h / scale,
      panX,
      panY - (portrait ? 1 : 0.42),
      yaw,
      pitch,
    );
    plus.disabled = zoom >= 2.35;
    minus.disabled = zoom <= 0.8;
    const used: { x: number; y: number; r: number }[] = [];
    for (const [i, s] of sites.entries()) {
      const b = nav.children[i] as HTMLButtonElement;
      const pos = world.project(s.x, 0, s.z);
      b.hidden = false;
      const r = b.offsetWidth / 2;
      const x = clamp(pos.x * w, r + 8, w - r - 8);
      const tall = h > 520;
      const min = tall ? (w <= 715 ? 124 : 86) : 49,
        max = h - (tall ? (w <= 715 ? 154 : 102) : 66);
      const base =
        pos.y * h +
        scale * [1.74, 1.35, 1.38, 1.34, 1.67][i] * s.size +
        (tall ? 21 : 13);
      const gap = tall ? 46 : 35;
      let y = clamp(base, min, max);
      b.hidden = pos.x < -0.04 || pos.x > 1.04 || pos.y < -0.05 || pos.y > 1.08;
      if (b.hidden) continue;
      const overlaps = (y: number) =>
        used.some(
          (p) => Math.abs(x - p.x) < r + p.r + 5 && Math.abs(y - p.y) < gap,
        );
      for (const sign of [1, -1, 2, -2]) {
        if (!overlaps(y)) break;
        y = clamp(base + sign * gap, min, max);
      }
      used.push({ x, y, r });
      b.style.left = x + "px";
      b.style.top = y + "px";
    }
    dirty = false;
  }
  function update() {
    const a = canvas.clientWidth,
      b = canvas.clientHeight;
    if (a !== w || b !== h || g.port !== lastPort) {
      const nextPortrait = a / b < 0.96;
      const rebuild = portrait !== nextPortrait || g.port !== lastPort;
      w = a;
      h = b;
      portrait = nextPortrait;
      lastPort = g.port;
      if (rebuild) {
        lastInfo = "";
        sites = world.build(g.port, portrait);
        nav.replaceChildren(
          ...sites.map(({ name }, i) => {
            const el = document.createElement("button");
            const label = name === "Court" ? courts[g.port].seat : name;
            el.setAttribute("aria-label", label);
            el.innerHTML = icon(signs[name]) + label;
            el.dataset.venue = name;
            el.onpointerenter = el.onfocus = () => (hover = i + 1);
            el.onpointerleave = el.onblur = () => (hover = 0);
            el.onclick = () => open(name);
            return el;
          }),
        );
        reset();
      }
      dirty = true;
    }
    if (dirty) arrange();
    const key = [g.port, g.cash, g.day, ...g.cargo, ui.lostSave].join();
    if (key === lastInfo) return;
    lastInfo = key;
    nav
      .querySelector('[data-venue="Tavern"]')!
      .classList.toggle("notice", g.morale < 100 || localWork(g).length > 0);
    root.querySelector("strong")!.textContent = g.port;
    root.querySelector("small")!.textContent = date(g);
    root.querySelector(".stock")!.innerHTML =
      `<span>${icon("Bank")}${money(g.cash).slice(3)}</span><span>${icon("cargo")}${holdLabel(g)}</span><span>${icon("Rations")}${g.cargo[rations]}</span><span>${icon("Goats")}${g.cargo[goats]}</span>`;
    root.querySelector<HTMLElement>(".warning")!.hidden = !ui.lostSave;
  }
  const active = () => ui.view === "Harbor" && !root.hidden;
  const pointers = new Map<number, { x: number; y: number }>();
  let dragged = false;
  function pick(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    return world.pick((e.clientX - rect.left) / w, (e.clientY - rect.top) / h);
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!active() || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragged = pointers.size > 1;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!active()) return;
    const p = pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType === "mouse") {
        hover = pick(e);
        canvas.style.cursor = hover ? "pointer" : "grab";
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
    if (id) open(sites[id - 1].name);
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
    if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      yaw += e.key === "ArrowLeft" ? 0.11 : -0.11;
    else if (e.key === "0") reset();
    else if (e.key === "+" || e.key === "=") zoomBy(1.22);
    else if (e.key === "-") zoomBy(1 / 1.22);
    else return;
    dirty = true;
    e.preventDefault();
  });
  return {
    draw(time: number, visible: boolean) {
      const hide = ui.view !== "Harbor";
      if (root.hidden !== hide) {
        root.hidden = hide;
        dirty = true;
        hover = 0;
        pointers.clear();
        if (!hide) lastInfo = "";
        canvas.style.cursor = hide ? "default" : "grab";
      }
      if (visible) update();
      world.draw(
        time,
        visible,
        hide || !labels ? 0 : hover,
        labels && !hide,
        scene.getEngine().getRenderWidth() / canvas.clientWidth,
      );
      if (!hide) {
        const tip = root.querySelector(".tip")!;
        const text = zoom > 1.01 ? "Drag to pan" : "Drag to rotate";
        if (tip.textContent !== text) tip.textContent = text;
        for (let i = 0; i < sites.length; i++)
          nav.children[i].classList.toggle("lit", hover === i + 1);
      }
    },
  };
}
