import { flightProgress } from "./weather";
import { Commerce } from "./commerce";
import { courts } from "./region";
import { CargoChoice } from "./shortage";
import { pressOn } from "./crew";
import { tavern, tavernState, backFromOffer } from "./tavern";
import { impactMs, revealMs, stampDurationMs } from "./seal";
import { interiors } from "./city/rooms";
import { Journal } from "./journal";
import { courierRumour } from "./economy";
import { flightView, type FlightSpeed } from "./flight";
import { Market } from "./market";
import type { Cue } from "./audio";
import { Control } from "@babylonjs/gui/2D/controls/control";
import { GoodsArt, Paint, gold, cream, type Hit } from "./paint";
import { atlas } from "./atlas";
import {
  type Game,
  type Port,
  ports,
  date,
  provision,
  workAtRoost,
  depart,
  flyDay,
  grounded,
  forage,
} from "./game";

const secondsPerDay = 3.2;
const panels = [
  "Market",
  "Cargo",
  "Tavern",
  "Dragon",
  "Journal",
  "Settings",
  "Court",
  "Warehouse",
  "Bank",
] as const;
type Panel = (typeof panels)[number];
export type View = Panel | "Harbor" | "Atlas" | "Flight";

export class Interface extends Control {
  view: View = "Harbor";
  private destination: Port | null = null;
  hover = "";
  hits: Hit[] = [];
  private cityRoom = interiors(this);
  lostSave = false;
  readonly market: Market;
  private goodsArt = new GoodsArt(() => this.redraw());
  private tavernArt = new Image();
  private storyArt = new Image();
  private board!: ReturnType<typeof tavernState>;
  private commerce = new Commerce();
  private journal = new Journal();
  private atlasArt = new Image();
  private portArt: Partial<Record<Port, HTMLImageElement>> = {};
  get flightTime() {
    return this.view === "Flight" ? (this.game.still ? 0 : this.elapsed) : null;
  }
  get progress() {
    const f = this.game.flight;
    return f
      ? flightProgress(f, this.game.still ? 0 : this.daySeconds / secondsPerDay)
      : 0;
  }
  private elapsed = 0;
  private paused = false;
  private speed: FlightSpeed = 1;
  private daySeconds = 0;

  private cargoChoice?: CargoChoice;
  private resolveShortage(drop?: number[]) {
    if (!(drop ? pressOn(this.game, drop) : forage(this.game))) return;
    this.cargoChoice = undefined;
    this.paused = false;
    this.daySeconds = 0;
    this.play("work");
    this.change();
  }

  get flying() {
    return (
      this.view === "Flight" &&
      !!this.game.flight &&
      !this.paused &&
      !grounded(this.game) &&
      !document.hidden
    );
  }
  updateFlight(seconds: number) {
    if (!this.flying) return;
    // Accelerate the game clock while keeping Asha's wingbeats at natural speed.
    this.elapsed += seconds;
    const previous = this.progress;
    this.daySeconds += seconds * this.speed;
    if (this.daySeconds >= secondsPerDay) {
      this.daySeconds -= secondsPerDay;
      if (!flyDay(this.game)) return;
      this.play("tick");
      this.change();
      if (!this.game.flight) this.open("Harbor");
    } else if (Math.floor(previous * 100) !== Math.floor(this.progress * 100)) {
      // Avoid uploading a new full-screen GUI texture every animation frame.
      this.redraw();
    }
  }
  constructor(
    public game: Game,
    private change: () => void,
    private play: (cue: Cue) => void,
    private navigate: (view: View) => void,
  ) {
    super("Harbor interface");
    if (game.flight) {
      this.view = "Flight";
      this.paused = true;
    }
    this.market = new Market(
      game,
      this.goodsArt,
      () => this.redraw(),
      change,
      play,
    );
    this.isHitTestVisible = false;
    this.isPointerBlocker = false;
  }
  redraw() {
    this.markAsDirty();
  }
  get contractPane() {
    const offer = this.view === "Tavern" && this.board.offer;
    if (offer && offer.stamp) return "stamping";
    return offer ? (offer.topic ?? "contract") : "";
  }
  updateTavern(now: number) {
    if (this.view !== "Tavern") return;
    if (this.board.receipt && now >= this.board.receipt.until) {
      this.board.receipt = undefined;
      this.redraw();
    }
    const stamp = this.board.offer?.stamp;
    if (!stamp) return;
    const elapsed = now - stamp.startedAt + (this.game.still ? revealMs : 0);
    if (stamp.elapsed < impactMs && elapsed >= impactMs) this.play("stamp");
    if (elapsed >= stampDurationMs) this.board.offer = undefined;
    else {
      if (stamp.elapsed >= revealMs) return;
      stamp.elapsed = elapsed;
    }
    this.redraw();
  }
  backFromOffer() {
    if (this.view !== "Tavern" || !backFromOffer(this.board)) return false;
    this.play("tick");
    this.redraw();
    return true;
  }
  open(view: View) {
    if (this.game.flight && view !== "Flight") {
      if (view === "Harbor") this.cargoChoice?.back();
      return;
    }
    if (view === "Flight") {
      this.paused = this.game.still;
      this.elapsed = 0;
      this.daySeconds = 0;
      this.speed = 1;
    }
    if (view === "Court" || view === "Warehouse" || view === "Bank")
      this.commerce = new Commerce();
    if (view === "Journal") this.journal = new Journal();
    if (view === "Tavern") {
      this.board = tavernState();
      const src = "./tavern-" + this.game.port.toLowerCase() + ".webp";
      if (this.tavernArt.getAttribute("src") !== src) {
        const art = new Image();
        art.onload = () => this.redraw();
        art.onerror = () => art.removeAttribute("src");
        art.src = src;
        this.tavernArt = art;
      }
    }
    this.market.reset();
    this.hover = "";
    if (view === "Atlas") {
      this.destination = null;
      for (const port of ports) {
        if (this.portArt[port]) continue;
        const image = new Image();
        image.onload = () => this.redraw();
        image.src = "./city/" + port.toLowerCase() + ".webp";
        this.portArt[port] = image;
      }
    }
    if (view === "Atlas" || view === "Tavern") {
      if (!this.atlasArt.src) {
        this.atlasArt.onload = () => this.redraw();
        this.atlasArt.src = "./wash.webp";
      }
    }
    if (view !== "Harbor" && view !== "Flight") this.play("open");
    this.navigate(view);
  }
  override _draw(context: Parameters<Control["_draw"]>[0]) {
    const c = context as CanvasRenderingContext2D;
    const w = this._currentMeasure.width,
      h = this._currentMeasure.height;
    const ratio = Math.min(
      w / 340,
      h / 340,
      (w / document.querySelector("canvas")!.clientWidth) *
        Math.min(1.35, Math.max(1, innerWidth / 1450)),
    );
    c.save();
    c.scale(ratio, ratio);
    const p = new Paint(c, w / ratio, h / ratio, this.hover);
    if (this.view === "Flight" && this.game.flight) {
      if (grounded(this.game)) {
        this.cargoChoice ??= new CargoChoice(
          this.game,
          this.goodsArt,
          () => this.redraw(),
          () => this.play("tick"),
          (drop) => this.resolveShortage(drop),
        );
        this.cargoChoice.draw(p);
      } else
        flightView(
          p,
          this.game,
          this.progress,
          this.paused,
          this.speed,
          (rate) => {
            this.paused = rate === null;
            if (rate) this.speed = rate;
            this.play("tick");
            this.redraw();
          },
        );
    } else if (this.view === "Atlas") {
      atlas(
        p,
        this.atlasArt,
        this.portArt,
        this.game,
        this.destination,
        (d) => {
          this.destination = d;
          this.play("tick");
          this.redraw();
        },
        (port) => {
          if (depart(this.game, port)) {
            this.destination = null;
            this.play("depart");
            this.change();
            this.open("Flight");
          }
        },
        () => this.open("Harbor"),
        (port) => {
          if (provision(this.game, port)) {
            this.play("buy");
            this.change();
          }
        },
        (port) => {
          if (workAtRoost(this.game, port)) {
            this.play("work");
            this.change();
          }
        },
        () => this.open("Market"),
      );
    } else if (this.view === "Tavern") {
      if (this.board.detail?.intro) {
        const story = this.board.detail;
        const src = story.art === "lantern" ? "./lantern.webp" : "./vara.webp";
        if (this.storyArt.getAttribute("src") !== src) {
          this.storyArt = new Image();
          this.storyArt.onload = () => this.redraw();
          this.storyArt.src = src;
        }
      }
      tavern(
        p,
        this.game,
        !this.board.offer &&
          this.board.detail?.intro &&
          this.storyArt.naturalWidth
          ? this.storyArt
          : this.tavernArt,
        this.atlasArt,
        this.board,
        (cue) => {
          if (cue) this.play(cue);
          if (cue === "tick") this.redraw();
          else this.change();
        },
        () => this.open("Harbor"),
      );
    } else if (this.view === "Market" || this.view === "Cargo") {
      this.cityRoom(p, this.view);
      this.market.draw(p, this.view === "Market", this.destination, () =>
        this.open("Harbor"),
      );
    } else if (this.view !== "Flight" && this.view !== "Harbor") {
      this.cityRoom(p, this.view);
      this.panel(p, this.view);
    }

    this.hits = p.hits;
    c.restore();
  }
  private panel(p: Paint, name: Exclude<Panel, "Cargo" | "Market" | "Tavern">) {
    const { w, h, c } = p,
      g = this.game;
    const besidePortrait = name !== "Journal" && name !== "Settings";
    const pw = Math.min(525, w - 24),
      ph = Math.min(466, h - 18),
      x = (w - pw) * (besidePortrait && w >= 850 ? 0.83 : 0.5),
      y = (h - ph) * (besidePortrait && h > w ? 0.84 : 0.5);
    const left = x + 21,
      right = x + pw - 21,
      mid = x + pw / 2;
    c.fillStyle = besidePortrait ? "#09091538" : "#030814a8";
    c.fillRect(0, 0, w, h);
    const close = () => this.open("Harbor");
    p.hit("Backdrop", 0, 0, w, h, close);
    p.hit("Panel", x, y, pw, ph, () => {});
    const bg = c.createLinearGradient(0, y, 0, y + ph);
    bg.addColorStop(0, "#202e40");
    bg.addColorStop(1, "#0a121f");
    p.frame(x, y, pw, ph, bg, gold, 14);
    p.frame(x + 6, y + 6, pw - 12, ph - 12, "transparent", "#ad8f5c77", 10);
    const head = 63;
    p.text(
      name === "Dragon"
        ? "Asha"
        : name === "Court"
          ? courts[g.port].seat
          : name,
      mid,
      y + head / 2 + 3,
      pw < 370 ? 26 : 32,
    );
    p.icon("close", right - 11, y + head / 2, 23);
    p.hit("Close", right - 36, y + head / 2 - 23, 48, 46, close);
    p.line(left, y + head, right, y + head, "#b18c54a8");
    p.diamond(mid, y + head, 7);
    if (name === "Court" || name === "Warehouse" || name === "Bank") {
      this.commerce.draw(
        p,
        g,
        name,
        (next) => {
          this.open(next);
          if (next === "Bank") this.commerce.showProperties();
        },
        left,
        y + head,
        right - left,
        ph - head - 16,
        () => this.redraw(),
        this.change,
      );
    } else if (name === "Settings") {
      const setting = (
        label: string,
        value: string,
        sy: number,
        run: () => void,
      ) => {
        p.button("", left, sy, right - left, 46, run, false, label);
        p.pair(
          label,
          value,
          left + 21,
          right - 21,
          sy + 23,
          18,
          cream,
          value === "On" ? "#a8e0c6" : gold,
        );
      };
      setting("Sound", g.muted ? "Off" : "On", y + 86, () => {
        g.muted = !g.muted;
        this.change();
      });
      setting("Motion", g.still ? "Reduced" : "Full", y + 146, () => {
        g.still = !g.still;
        this.change();
      });
      p.text(
        this.lostSave ? "Temporary session" : "Autosave on this device",
        mid,
        y + ph - 73,
        19,
        gold,
      );
      p.text("Dragongilt", mid, y + ph - 45, 19);
      p.small("The Monsoon Trade", mid, y + ph - 23, 12, cream);
    } else if (name === "Journal") {
      this.journal.draw(
        p,
        g,
        left,
        right,
        y + head,
        y + ph - 16,
        () => this.redraw(),
        (job) => {
          this.open("Tavern");
          this.board.focus = job?.id;
          if (job?.intro) this.board.detail = job;
        },
      );
    } else {
      const tip = courierRumour(g);
      const lines = tip
        ? tip.until
          ? [
              `A courier dragon left ${tip.port}`,
              tip.age === 1
                ? "yesterday. She heard the guild"
                : tip.age + " days ago. She heard the guild",
              "wanted " +
                tip.good +
                " by " +
                date({ day: tip.until }, false) +
                ".",
            ]
          : [
              `A courier dragon from ${tip.port}`,
              `told me ${tip.good} fetched a fine price`,
              `when she was there ${tip.age === 1 ? "yesterday" : `${tip.age} days ago`}.`,
            ]
        : ["The courier dragons haven’t", "brought me any trade tips yet."];
      p.small("Indigo dragon", mid, y + 86, 12);
      p.badge("Companion", mid, y + 114, 108);
      lines.forEach((s, i) =>
        p.text(
          s,
          mid,
          y + Math.max(180, ph * 0.49) + (i - (lines.length - 1) / 2) * 26,
          pw < 375 ? 18 : 22,
          i === 2 ? gold : cream,
          "center",
          "EB Garamond",
          0,
          400,
          right - left,
        ),
      );
      p.button(
        "Return to port",
        left,
        y + ph - 74,
        right - left,
        47,
        close,
        true,
      );
    }
  }
}
