import "./city.css";
import { paths } from "../paint";
import { date, goods, holdLabel, load, money, grain, type Game } from "../game";
import { courts, fields } from "../region";
import { questStop } from "../quests";
import { courierRumour } from "../economy";
import type { Interface, View } from "../ui";
import { atmosphere } from "./life";
import { interiors } from "./rooms";

const icons = {
  Court: "M2 7l5 4 5-8 5 8 5-4-3 11H5zM5 21h14M12 12l1 1-1 1-1-1z",
  Bank: paths.court,
  Market: paths.market,
  Tavern: paths.tavern,
  Warehouse: paths.warehouse,
  Atlas: "M12 2a10 10 0 1 0 .01 0M16 7l-2.6 6.4L7 17l3.6-6.4zM11 11l2 2",
  Dragon:
    "M2 15Q5 9 10 8L8 4l6 2 7-4-4 6 5-1-4 5q3 4 2 9l-4-2-6 3 3-6-8 2zM9 12l2-1",
  coin: "M12 2a10 10 0 1 0 .01 0M12 5a7 7 0 1 0 .01 0M10 16V8h3c3 0 3 4 0 4h-3m2 0 3 4",
  Cargo: paths.cargo,
  Journal: paths.journal,
  Settings: paths.settings,
};
const icon = (name: keyof typeof icons) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
// Anchors in the wide painting, then the re-composed phone painting.
const landmarks = {
  Court: [20, 22, 25, 19],
  Bank: [51, 26, 54, 33],
  Tavern: [14, 36, 18, 40],
  Warehouse: [76, 36, 78, 41],
  Market: [38, 55, 37, 57],
  Atlas: [21, 49, 23, 47],
  Dragon: [78, 46, 77, 45],
};
type Place = keyof typeof landmarks;
const places = Object.keys(landmarks) as Place[];

// Hit areas follow the painted silhouettes, including the chart and snout.
// Left, top, width, height as a percentage of the parent image.
const zones: Record<Place, number[][]> = {
  Court: [
    [7, 5, 26, 18],
    [10, 21, 31, 9],
  ],
  Tavern: [
    [2, 37, 27, 32],
    [2, 43, 32, 18],
  ],
  Bank: [
    [40, 30, 19, 21],
    [37, 36, 28, 12],
  ],
  Market: [
    [29, 55, 30, 32],
    [26, 56, 37, 20],
  ],
  Warehouse: [
    [62, 42, 24, 14],
    [66, 45, 23, 9],
  ],
  Dragon: [[39, 7, 61, 54]],
  Atlas: [[3, 61, 38, 24]],
};
function trade(g: Game) {
  const city = g.region.cities[g.port],
    crop = fields(g.port, g.day);
  if (city.law !== "Open trade") return city.law;
  if (crop.flood) return "Roads flooded";
  if (g.books.stock[g.port][grain] < 10) return "Grain scarce";
  if (crop.harvest) return crop.drought ? "Poor harvest" : "Grain harvest";
  if (crop.lean) return "Lean season";
  if (city.order) return goods[city.order.good] + " wanted";
  return "";
}

export function cityView(
  canvas: HTMLCanvasElement,
  ui: Interface,
  sound: import("../audio").Sound,
) {
  const g = ui.game;
  const root = document.createElement("main");
  root.id = "vista";
  root.innerHTML = `
 <div class="camera">
  <div class="district">
   <img class="land" alt="" draggable="false">
   <canvas aria-hidden="true" class="life"></canvas>
  </div>
  <div class="roost"><img src="./city/roost.webp" draggable="false" alt=""><i></i></div>
 </div>
 <div class='arrival'></div>
 <header><h1></h1><div><time></time><b></b><span></span></div><small></small></header>
 <footer>
  <span>${icon("coin")}<strong></strong></span>
  <button data-to="Cargo">${icon("Cargo")}<span>Cargo</span> <strong></strong></button>
  <button data-to="Journal">${icon("Journal")}Journal</button>
  <button data-to="Settings" aria-label="Settings">${icon("Settings")}</button>
 </footer>`;
  canvas.after(root);
  const get = <T extends HTMLElement = HTMLElement>(s: string) =>
    root.querySelector<T>(s)!;
  const camera = get(".camera"),
    district = get(".district"),
    roost = get(".roost"),
    land = get<HTMLImageElement>(".land");
  const life = atmosphere(get<HTMLCanvasElement>(".life"));
  ui.cityRoom = interiors(ui);
  const labels = places.map((name) => {
    const spot = document.createElement("button");
    spot.className = "spot";
    spot.dataset.to = name;
    spot.innerHTML = `<span>${icon(name)}<strong></strong></span><i></i><small></small>`;
    const zone = document.createElement("div");
    zone.className = "zone";
    zone.dataset.to = name;
    (name === "Dragon" || name === "Atlas" ? roost : district).append(
      zone,
      spot,
    );
    return spot;
  });
  let previous: View | undefined,
    port = "",
    lastWidth = 0,
    lastHeight = 0,
    origin = "50% 50%",
    start = 0;
  let tx = 0,
    ty = 0,
    dx = 0,
    dy = 0;
  function setup() {
    const w = root.clientWidth,
      h = root.clientHeight;
    const tall = w / h < 0.95;
    lastWidth = w;
    lastHeight = h;
    const newPort = port !== g.port;
    port = g.port;
    root.classList.toggle("portrait", tall);
    root.dataset.port = port;
    const src =
      "./city/" + port.toLowerCase() + (tall ? "-tall" : "") + ".webp";
    if (land.getAttribute("src") !== src) land.src = src;
    const crop = fields(g.port, g.day);
    life.setup(g, tall, crop);
    get("h1").textContent = port;
    get("time").textContent = date(g);
    get("header span").textContent =
      "Reputation " + g.quests.reputation[g.port];
    get("header small").textContent = ui.lostSave ? "Autosave unavailable" : "";
    get("footer span strong").textContent = money(g.cash);
    get("footer button strong").textContent = holdLabel(g);
    const store = g.region.stores[g.port],
      order = g.region.cities[g.port].order;
    const notes: Partial<Record<Place, string>> = {
      Tavern: g.quests.active.some((q) => questStop(q) === g.port)
        ? "Job in town"
        : g.morale < 100
          ? "Rest here"
          : "",
      Court: order && g.quests.reputation[g.port] >= 6 ? order.title : "",
      Market: trade(g),
      Warehouse: store ? load(store) + " kg stored" : "",
      Dragon: courierRumour(g) ? "Courier news" : "",
    };
    labels.forEach((el, i) => {
      const name = places[i],
        xy = landmarks[name],
        offset = tall ? 2 : 0;
      const [left, top, width, height] =
        zones[name][tall ? 1 : 0] ?? zones[name][0];
      const zone = el.previousElementSibling as HTMLElement;
      Object.assign(zone.style, {
        left: left + "%",
        top: top + "%",
        width: width + "%",
        height: height + "%",
      });
      el.style.left = xy[offset] + "%";
      const south = tall && port !== "Bombay" && zones[name].length === 2;
      el.style.top = xy[offset + 1] - (south ? 4 : 0) + "%";
      el.querySelector("strong")!.textContent =
        name === "Court"
          ? courts[g.port].seat
          : name === "Dragon"
            ? "Asha"
            : name;
      el.querySelector("small")!.textContent = notes[name] || "";
    });
    if (newPort) start = performance.now();
    return newPort;
  }
  root.onpointermove = (e) => {
    if (e.pointerType === "mouse" || e.buttons) {
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
    }
  };
  root.onpointerleave = root.onpointerup = () => {
    tx = ty = 0;
  };
  root.onpointerdown = () => {
    if (!g.muted) sound.toggle(true);
  };
  get("button[data-to=Cargo]").setAttribute("aria-label", "Cargo");
  root.onclick = (e) => {
    const hit = (e.target as Element).closest<HTMLElement>("[data-to]");
    if (!hit || ui.view !== "Harbor" || root.inert) return;
    ui.open(hit.dataset.to as View);
  };
  // A single history entry covers a visit, including nested panels.
  const inRoom = () => history.state?.visit === true;
  if (inRoom()) history.replaceState(null, "");
  window.addEventListener("popstate", () => {
    if (!g.flight && ui.view !== "Harbor") ui.open("Harbor");
  });
  function change(view: View) {
    const home = view === "Harbor";
    root.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    if (home) {
      root.hidden = false;
      root.inert = false;
      const arrival = setup();
      if (inRoom()) history.back();
      if (previous)
        root
          .querySelector<HTMLButtonElement>(
            'button[data-to="' + previous + '"]',
          )
          ?.focus({ preventScroll: true });
      if (!g.still) {
        const duration = arrival ? 1450 : 360;
        camera.animate(
          [
            {
              transform: arrival ? "scale(1.19) translateY(4%)" : "scale(1.12)",
              transformOrigin: arrival ? "55% 0" : origin,
            },
            { transform: "none" },
          ],
          { duration, easing: "cubic-bezier(.18,.68,.18,1)" },
        );
        if (arrival) {
          get(".arrival").animate(
            [
              { opacity: 0.98, transform: "scale(1)" },
              { opacity: 0, transform: "scale(2.1)" },
            ],
            { duration: 1120, easing: "ease-out" },
          );
          roost.animate(
            [{ transform: "translateY(32%)" }, { transform: "none" }],
            { duration, easing: "ease-out" },
          );
          root.querySelectorAll(".spot,header,footer").forEach((el) =>
            el.animate([{ opacity: 0 }, { opacity: 1 }], {
              delay: 300,
              duration: 550,
              fill: "backwards",
            }),
          );
        }
      }
    } else {
      sound.shower(0);
      if (!g.flight && !inRoom()) history.pushState({ visit: true }, "");
      root.inert = true;
      canvas.focus({ preventScroll: true });
      if (previous === "Harbor" && !g.still) {
        const el = root
          .querySelector<HTMLElement>('button[data-to="' + view + '"]')
          ?.getBoundingClientRect();
        origin = el
          ? `${el.x + el.width / 2}px ${el.y + el.height / 2}px`
          : "center";
        const atlas = view === "Atlas";
        camera.style.transformOrigin = atlas ? "center" : origin;
        camera.animate(
          [
            { transform: "none" },
            { transform: atlas ? "scale(.73) translateY(12%)" : "scale(1.55)" },
          ],
          { duration: 480, easing: "ease-in-out" },
        );
        root.querySelectorAll("header,footer,.spot").forEach((el) =>
          el.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 135,
            fill: "forwards",
          }),
        );
        const fade = root.animate(
          [{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }],
          { duration: 450, fill: "forwards" },
        );
        fade.onfinish = () => {
          root.hidden = true;
        };
      } else root.hidden = true;
    }
    previous = view;
  }
  return {
    draw(time: number) {
      if (previous !== ui.view) change(ui.view);
      if (ui.view !== "Harbor") return;
      if (root.clientWidth !== lastWidth || root.clientHeight !== lastHeight)
        setup();
      if (!g.still) {
        dx += (tx - dx) * 0.09;
        dy += (ty - dy) * 0.09;
        district.style.transform = `translate(${-dx * 1.3}%,${-dy * 1.1}%)`;
        roost.style.transform = `translate(${-dx * 3}%,${-dy * 3}%)`;
      } else district.style.transform = roost.style.transform = "";
      const rain = life.draw(
        g.still ? 0 : time,
        g.still ? 0 : (performance.now() - start) / 1000,
      );
      roost.classList.toggle(
        "blink",
        !g.still && time % 6.8 < 0.14 && time > 1,
      );
      sound.shower(rain);
      camera.style.setProperty("--rain", rain.toFixed(2));
    },
  };
}
