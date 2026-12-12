import "@fontsource/eb-garamond/latin-400.css";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/assistant/latin-600.css";
import { Engine } from "@babylonjs/core/Engines/engine";
import { AdvancedDynamicTexture } from "@babylonjs/gui/2D/advancedDynamicTexture";
import { openDB } from "idb";
import { begin, type Game } from "./game";
import { harbor } from "./harbor";
import { Interface, type View } from "./ui";
import { Sound } from "./audio";

async function start() {
  const canvas = document.querySelector("canvas")!;
  const engine = new Engine(canvas, false, {
    stencil: false,
    preserveDrawingBuffer: false,
  });
  const world = harbor(engine);
  const sound = new Sound();
  const db = await openDB(
    "dragongilt:" + new URL(".", location.href).pathname,
    1,
    {
      upgrade(d) {
        d.createObjectStore("saves");
      },
    },
  ).catch(() => null);
  const game: Game = (await db?.get("saves", "v1")) ?? begin();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) game.still = true;
  world.location(game.port);
  const gui = AdvancedDynamicTexture.CreateFullscreenUI(
    "Game",
    true,
    world.scene,
  );
  let time = 0,
    fade = 0,
    next: View | undefined,
    dirty = true;
  const ui = new Interface(
    game,
    () => {
      sound.toggle(!game.muted);
      if (db)
        void db.put("saves", game, "v1").catch(() => {
          ui.lostSave = true;
          ui.redraw();
        });
      ui.redraw();
    },
    (view) => {
      if (view === "Atlas" || ui.view === "Atlas") {
        if (!game.still) {
          next = view;
          fade = 1;
          return;
        }
        world.location(game.port);
      }
      ui.view = view;
      ui.redraw();
    },
  );
  ui.lostSave = !db;
  gui.addControl(ui);
  function resize() {
    engine.setHardwareScalingLevel(
      1 /
        Math.min(
          devicePixelRatio,
          2,
          2400 / Math.max(canvas.clientWidth, canvas.clientHeight),
        ),
    );
    engine.resize();
    ui.redraw();
    dirty = true;
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  await Promise.all(
    ['400 20px "EB Garamond"', "600 20px Cinzel", "600 14px Assistant"].map(
      (f) => document.fonts.load(f),
    ),
  );
  function target(e: PointerEvent) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const s = Math.min(
      w / 340,
      h / 340,
      Math.min(1.35, Math.max(1, innerWidth / 1450)),
    );
    const bounds = canvas.getBoundingClientRect(),
      css = getComputedStyle(canvas);
    const px = (e.clientX - bounds.left - parseFloat(css.paddingLeft)) / s,
      py = (e.clientY - bounds.top - parseFloat(css.paddingTop)) / s;
    return [...ui.hits]
      .reverse()
      .find(
        ({ x, y, w, h }) => px >= x && px <= x + w && py >= y && py <= y + h,
      );
  }
  canvas.onpointermove = (e) => {
    if (e.pointerType !== "mouse" || fade) return;
    const id = target(e)?.id ?? "";
    if (id !== ui.hover) {
      canvas.style.cursor = id && id !== "Panel" ? "pointer" : "default";
      ui.hover = id;
      ui.redraw();
      dirty = true;
    }
  };
  let pressed: string | undefined;
  canvas.onpointerdown = (e) => {
    pressed = target(e)?.id;
    if (!game.muted) sound.toggle(true);
  };
  canvas.onpointerup = (e) => {
    const hit = target(e);
    if (!fade && hit && hit.id === pressed) {
      hit.run();
      dirty = true;
    }
    pressed = undefined;
  };
  window.onkeydown = (e) => {
    if (fade || e.repeat) return;
    const view = (
      {
        m: "Market",
        d: "Dragon",
        c: "Cargo",
        a: "Atlas",
        j: "Journal",
        escape: "Harbor",
      } as Record<string, View>
    )[e.key.toLowerCase()];
    if (view) {
      ui.open(view);
      dirty = true;
    }
  };
  let last = performance.now();
  engine.runRenderLoop(() => {
    const now = performance.now();
    if (
      !dirty &&
      !fade &&
      now - last < (game.still || ui.view === "Atlas" ? 200 : 30)
    )
      return;
    const dt = Math.min(70, now - last);
    last = now;
    dirty = false;
    if (!game.still) time += dt * 0.001;
    if (fade) {
      fade += dt;
      if (fade > 200 && next) {
        ui.view = next;
        next = undefined;
        ui.redraw();
        world.location(game.port);
      }
      // Fade through ink while swapping the atlas and harbor in the same scene.
      canvas.style.opacity = String(Math.min(1, Math.abs(fade - 200) / 200));
      if (fade >= 400) fade = 0;
    }
    world.draw(time);
    canvas.dataset.view = ui.view;
    canvas.dataset.port = game.port;
    canvas.dataset.balance = String(game.cash);
  });
}
start().catch((error) => {
  console.error(error);
  document.body.textContent =
    "Dragongilt could not start. Enable WebGL and reload the page.";
});

// Preview URLs must disappear when the pull request closes.
if (
  import.meta.env.PROD &&
  "serviceWorker" in navigator &&
  !location.pathname.includes("/pr/")
) {
  void navigator.serviceWorker
    .register("./sw.js", { scope: "./" })
    .catch(() => console.warn("Offline cache unavailable"));
}
