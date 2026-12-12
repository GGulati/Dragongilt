import "@fontsource/eb-garamond/latin-400.css";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/assistant/latin-600.css";
import { Engine } from "@babylonjs/core/Engines/engine";
import { AdvancedDynamicTexture } from "@babylonjs/gui/2D/advancedDynamicTexture";
import { openDB } from "idb";
import { restore } from "./game";
import { harbor } from "./harbor";
import { Interface, type View } from "./ui";
import type { Hit } from "./paint";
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
  const game = restore(await db?.get("saves", "v1"));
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
    (cue) => {
      if (!game.muted) sound.play(cue);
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
  function point(e: PointerEvent) {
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
    return { px, py };
  }
  function target(e: PointerEvent) {
    const { px, py } = point(e);
    return [...ui.hits]
      .reverse()
      .find(
        ({ x, y, w, h }) => px >= x && px <= x + w && py >= y && py <= y + h,
      );
  }
  let pressed: Hit | undefined;
  let origin = { px: 0, py: 0 };
  function slide(e: PointerEvent) {
    const { px, py } = point(e);
    pressed?.drag?.(px - origin.px, py - origin.py);
    dirty = true;
  }
  function cancelPress() {
    pressed?.cancel?.();
    pressed = undefined;
    dirty = true;
  }
  canvas.onpointermove = (e) => {
    if (!e.isPrimary || fade) return;
    if (pressed?.drag) {
      slide(e);
      return;
    }
    if (e.pointerType !== "mouse") return;
    const id = target(e)?.id ?? "";
    if (id !== ui.hover) {
      canvas.style.cursor = id && id !== "Panel" ? "pointer" : "default";
      ui.hover = id;
      ui.redraw();
      dirty = true;
    }
  };
  canvas.onpointerdown = (e) => {
    if (fade || !e.isPrimary || e.button !== 0) return;
    origin = point(e);
    pressed = target(e);
    if (!game.muted) sound.toggle(true);
    if (pressed?.drag) {
      canvas.setPointerCapture(e.pointerId);
      slide(e);
    }
  };
  canvas.onpointercancel = (e) => {
    if (e.isPrimary) cancelPress();
  };
  canvas.onpointerup = (e) => {
    if (!e.isPrimary) return;
    const hit = target(e);
    if (pressed?.drag && !fade) {
      slide(e);
      pressed.run();
    } else if (!fade && hit && hit.id === pressed?.id) {
      hit.run();
      dirty = true;
    }
    pressed = undefined;
  };
  canvas.onlostpointercapture = cancelPress;
  window.addEventListener("blur", cancelPress);
  window.onkeydown = (e) => {
    if (fade) return;
    if (!game.muted) sound.toggle(true);
    if (pressed?.drag) cancelPress();
    if (e.repeat) return;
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
