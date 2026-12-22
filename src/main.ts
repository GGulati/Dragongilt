import "@fontsource/eb-garamond/latin-400.css";
import "@fontsource/eb-garamond/latin-400-italic.css";
import "@fontsource/pinyon-script/latin-400.css";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/assistant/latin-600.css";
import "@fontsource/assistant/latin-700.css";
import { Engine } from "@babylonjs/core/Engines/engine";
import { AdvancedDynamicTexture } from "@babylonjs/gui/2D/advancedDynamicTexture";
import { openDB } from "idb";
import { restore } from "./game";
import { Scene } from "@babylonjs/core/scene";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { sky } from "./sky";
import { cityView } from "./city";
import { Interface, type View } from "./ui";
import type { Hit } from "./paint";
import { Sound } from "./audio";

async function start() {
  const canvas = document.querySelector("canvas")!;
  const engine = new Engine(canvas, false, {
    stencil: false,
    preserveDrawingBuffer: false,
  });
  const scene = new Scene(engine);
  scene.activeCamera = new FreeCamera("Flight", new Vector3(0, 0, -10), scene);
  let flight: ReturnType<typeof sky> | undefined;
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
  const game = restore(await db?.get("saves", "current"));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) game.still = true;
  const gui = AdvancedDynamicTexture.CreateFullscreenUI("Game", true, scene);
  let time = 0,
    fade = 0,
    next: View | undefined,
    dirty = true;
  const ui = new Interface(
    game,
    () => {
      sound.toggle(!game.muted);
      if (db)
        void db.put("saves", game, "current").catch(() => {
          ui.lostSave = true;
          ui.redraw();
        });
      ui.redraw();
    },
    (cue) => {
      if (!game.muted) sound.play(cue);
    },
    (view) => {
      if (view === "Atlas") flight ??= sky(scene);
      if (view === "Atlas" || ui.view === "Atlas" || ui.view === "Flight") {
        if (!game.still && ui.view !== "Harbor") {
          next = view;
          fade = 1;
          return;
        }
      }
      ui.view = view;
      ui.redraw();
    },
  );
  const city = cityView(canvas, ui, sound);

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
    [
      '400 20px "EB Garamond"',
      'italic 400 20px "EB Garamond"',
      '400 30px "Pinyon Script"',
      "600 20px Cinzel",
      "600 14px Assistant",
      "700 14px Assistant",
    ].map((f) => document.fonts.load(f)),
  );
  function point(e: MouseEvent) {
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
  let pan: { px: number; py: number; scrolling: boolean } | undefined;

  // A vertical drag can start anywhere on a card, including Buy or a slider.
  // Lock to the first deliberate axis so crossing a control cannot trade.
  function moveCard(e: PointerEvent) {
    if (!pan) return false;
    const { px, py } = point(e);
    const dx = Math.abs(px - pan.px),
      dy = Math.abs(py - pan.py);
    if (!pan.scrolling) {
      if (Math.max(dx, dy) < 7) return false;
      if (pressed?.drag && dx > dy) {
        pan = undefined;
        return false;
      }
      pressed = undefined;
      pan.scrolling = true;
      ui.hover = "";
    }
    ui.market.scroll(pan.py - py);
    pan.py = py;
    dirty = true;
    return true;
  }
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (fade || ui.view !== "Market" || e.ctrlKey) return;
      e.preventDefault();
      cancelPress();
      ui.market.scroll(
        e.deltaY * (e.deltaMode === 1 ? 18 : 1),
        e.deltaMode === 2,
      );
    },
    { passive: false },
  );

  function cancelPress() {
    pan = undefined;
    pressed?.cancel?.();
    pressed = undefined;
    dirty = true;
  }
  canvas.onpointermove = (e) => {
    if (!e.isPrimary || fade) return;
    if (moveCard(e) || pan) return;
    if (pressed?.drag) {
      pressed.drag(point(e).px);
      dirty = true;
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
  // Suppress the browser menu while adjusting a quantity on mobile.
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (fade || !e.isPrimary || e.button !== 0) return;
    if (pressed || pan) cancelPress();
    pressed = target(e);
    if (!game.muted) sound.toggle(true);
    const pos = point(e);
    if (ui.view === "Market" && ui.market.canPan(pos.px, pos.py)) {
      pan = { ...pos, scrolling: false };
      canvas.setPointerCapture(e.pointerId);
    } else if (pressed?.drag) {
      canvas.setPointerCapture(e.pointerId);
      pressed.drag(point(e).px);
      dirty = true;
    }
  };
  canvas.onpointercancel = (e) => {
    if (e.isPrimary) cancelPress();
  };
  canvas.onpointerup = (e) => {
    if (!e.isPrimary) return;
    if (moveCard(e)) {
      pan = undefined;
      return;
    }
    pan = undefined;
    if (pressed?.drag) {
      // A captured slider can finish over a price. Only a separate tap may trade.
      pressed.drag(point(e).px);
      pressed = undefined;
      dirty = true;
      return;
    }
    const hit = target(e);
    if (fade || !hit || hit.id !== pressed?.id) {
      cancelPress();
      return;
    }
    pressed = undefined;
    hit.run();
    dirty = true;
  };
  canvas.onlostpointercapture = cancelPress;
  window.addEventListener("blur", cancelPress);
  document.addEventListener("visibilitychange", cancelPress);
  window.addEventListener("resize", cancelPress);
  window.onkeydown = (e) => {
    if (fade) return;
    if (!game.muted) sound.toggle(true);
    if (pressed?.drag || pan) {
      cancelPress();
      if (e.key === "Escape") return;
    }
    if (ui.view === "Market") {
      const distance: Record<string, number> = {
        ArrowUp: -50,
        ArrowDown: 50,
        PageDown: 1,
        PageUp: -1,
        Home: -Infinity,
        End: Infinity,
      };
      if (Object.hasOwn(distance, e.key)) {
        e.preventDefault();
        ui.market.scroll(distance[e.key], e.key.startsWith("Page"));
        dirty = true;
        return;
      }
    }
    if (e.repeat) return;
    if (e.key === "Escape" && ui.backFromOffer()) {
      dirty = true;
      return;
    }
    const view = (
      {
        s: "Settings",
        p: "Court",
        w: "Warehouse",
        b: "Bank",
        m: "Market",
        t: "Tavern",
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
      now - last <
        (game.still || ui.view === "Atlas"
          ? 200
          : ui.view === "Flight"
            ? 15
            : 30)
    )
      return;
    const elapsed = Math.min(250, now - last);
    const dt = Math.min(70, elapsed);
    last = now;
    dirty = false;
    if (!game.still) time += dt * 0.001;
    if (fade) {
      fade += dt;
      if (fade > 200 && next) {
        ui.view = next;
        next = undefined;
        ui.redraw();
      }
      // Fade through ink between the chart, the flight and the arriving city.
      canvas.style.opacity = String(Math.min(1, Math.abs(fade - 200) / 200));
      if (fade >= 400) fade = 0;
    }
    if (!fade) ui.updateFlight(elapsed / 1000);
    ui.updateTavern(now);
    city.draw(time);
    if (ui.view !== "Harbor") {
      // A saved flight can resume before the player opens the Atlas.
      if (ui.view === "Flight") flight ??= sky(scene);
      const rain = flight?.(game, ui.flightTime, ui.progress);
      sound.shower(ui.flying ? (rain ?? 0) : 0);
      scene.render();
    }
    canvas.dataset.view = ui.view;
    canvas.dataset.contract = ui.contractPane;
    canvas.dataset.port = game.port;
    canvas.dataset.balance = String(game.cash);
    canvas.dataset.day = String(game.day);
    canvas.dataset.cargo = game.cargo.join(",");
    canvas.dataset.flight = game.flight ? String(game.flight.flown) : "";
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
