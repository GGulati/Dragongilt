import { Commerce } from "./commerce";
import { courts } from "./region";
import { CargoChoice } from "./shortage";
import { pressOn } from "./crew";
import { tavern, tavernState, backFromOffer } from "./tavern";
import { impactMs, revealMs, stampDurationMs } from "./seal";
import { localWork } from "./quests";
import { Journal } from "./journal";
import { courierRumour } from "./economy";
import { flightView, type FlightSpeed } from "./flight";
import { Market } from "./market";
import type { Cue } from "./audio";
import { Control } from "@babylonjs/gui/2D/controls/control";
import {
  GoodsArt,
  Paint,
  gold,
  cream,
  ink,
  type Hit,
  type Icon,
} from "./paint";
import { atlas } from "./atlas";
import {
  type Game,
  type Port,
  ports,
  grain,
  goats,
  money,
  date,
  sky,
  provision,
  workAtRoost,
  depart,
  flyDay,
  grounded,
  forage,
} from "./game";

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
  cityRoom?: (p: Paint, view: View) => void;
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

  updateFlight(seconds: number) {
    if (
      this.view !== "Flight" ||
      !this.game.flight ||
      this.paused ||
      grounded(this.game) ||
      document.hidden
    )
      return;
    // Accelerate the game clock while keeping Asha's wingbeats at natural speed.
    this.elapsed += seconds;
    this.daySeconds += seconds * this.speed;
    if (this.daySeconds >= 3.2) {
      this.daySeconds -= 3.2;
      if (!flyDay(this.game)) return;
      this.play("tick");
      this.change();
      if (!this.game.flight) this.open("Harbor");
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
        flightView(p, this.game, this.paused, this.speed, (rate) => {
          this.paused = rate === null;
          if (rate) this.speed = rate;
          this.play("tick");
          this.redraw();
        });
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
      this.cityRoom?.(p, this.view);
      this.market.draw(
        p,
        this.view === "Market",
        this.destination,
        () => this.open("Harbor"),
        !!this.cityRoom,
      );
    } else if (this.view !== "Flight") {
      if (!this.cityRoom) this.harbor(p);
      if (this.view !== "Harbor") {
        p.hits = [];
        this.cityRoom?.(p, this.view);
        this.panel(p, this.view);
      }
    }

    this.hits = p.hits;
    c.restore();
  }
  private harbor(p: Paint) {
    const { w, h, c } = p,
      g = this.game;
    if (this.lostSave && this.view === "Harbor") {
      const bw = Math.min(370, w - 26),
        by = w < 730 ? 106 : 86;
      p.frame((w - bw) / 2, by, bw, 61, "#301c1bf5", "#dca579");
      p.small("Autosave unavailable", w / 2, by + 18, 13, "#ffb190");
      p.text(
        "Closing the game will lose your progress.",
        w / 2,
        by + 41,
        16,
        cream,
        "center",
        "Assistant",
        0,
        600,
        bw - 14,
      );
    }
    const mobile = w < 730,
      compact = h < 520,
      margin = mobile ? 19 : Math.round(w * 0.041);
    const top = compact ? 34 : mobile ? 40 : 53;
    const grad = c.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#060914e8");
    grad.addColorStop(0.105, "#09101b77");
    grad.addColorStop(0.24, "#111b2a00");
    grad.addColorStop(0.56, "#07112100");
    grad.addColorStop(0.84, "#060d1cc4");
    grad.addColorStop(1, "#050b16ff");
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    c.shadowColor = "#000a";
    c.shadowBlur = 6;
    c.shadowOffsetY = 2;
    const mark = mobile ? 35 : compact ? 39 : 53;
    const mx = margin + mark / 2;
    p.ring(mx, top, mark / 2, gold, "#0a13229c");
    p.icon("dragon", mx, top, mark * 0.75);
    p.diamond(mx, top + mark / 2, 5);
    p.diamond(mx, top - mark / 2, 5);
    p.text(
      "Dragongilt",
      margin + mark + (mobile ? 9 : 15),
      top + 2,
      mobile ? 17 : compact ? 22 : 28,
      cream,
      "left",
      "Cinzel",
      mobile ? 1 : 2.6,
      600,
    );
    const toggle = () => {
      g.muted = !g.muted;
      this.change();
    };
    const settingsWidth = mobile ? 86 : 113;
    const settingsX = w - margin - settingsWidth;
    const settingsHot = p.hit(
      "Settings",
      settingsX,
      top - 22,
      settingsWidth,
      44,
      () => this.open("Settings"),
    );
    const r = mobile ? 17 : 20;
    p.frame(
      settingsX,
      top - r,
      settingsWidth,
      2 * r,
      settingsHot ? "#59472e" : "#0b14229e",
      settingsHot ? cream : "#e1bd79a8",
      8,
    );
    p.icon("settings", settingsX + r, top, r, gold);
    p.text(
      "Settings",
      settingsX + r * 1.75,
      top + 1,
      mobile ? 15 : 19,
      cream,
      "left",
    );
    const soundX = settingsX - (mobile ? 26 : 34);
    const icon = g.muted ? "mute" : "sound";
    const hotSound = p.hit(icon, soundX - 22, top - 22, 44, 44, toggle);
    p.ring(
      soundX,
      top,
      r,
      hotSound ? cream : "#e1bd79a8",
      hotSound ? "#59472e" : "#0b14229e",
    );
    p.icon(icon, soundX, top, r + 1, cream);

    const ry = mobile ? top + 43 : top;
    const showFood = mobile || w >= 860;
    const right = mobile ? w - margin : soundX - 40;
    const cashEnd = showFood ? right - 117 : right;
    const start = mobile ? margin : cashEnd - 114;
    p.text(
      money(g.cash),
      start,
      ry + 2,
      mobile ? 19 : 22,
      cream,
      "left",
      "EB Garamond",
      0,
      400,
      cashEnd - start,
    );
    if (showFood) {
      const sx = right - 81;
      p.icon("Grain", sx, ry, 19);
      p.text(String(g.cargo[grain]), sx + 14, ry + 1, 18, cream, "left");
      p.icon("Goats", sx + 48, ry, 19);
      p.text(String(g.cargo[goats]), sx + 62, ry + 1, 18, cream, "left");
      if (this.view === "Harbor")
        p.hit("Provisions", sx - 11, ry - 19, 100, 38, () =>
          this.open("Cargo"),
        );
    }
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    const bottom = compact ? 18 : mobile ? 24 : 44;
    const twoRows = w < 1130;
    const stacked = mobile && !compact;
    const rowGap = compact ? 62 : mobile ? 76 : 90;
    const loc = mobile
      ? h - bottom - (compact ? 142 : 104 + rowGap)
      : h - bottom;
    c.shadowColor = "#080606";
    c.shadowBlur = 12;
    const size = compact ? 40 : mobile ? 54 : w < 1000 ? 56 : 78;
    if (mobile && compact) {
      p.text(g.port, margin, loc, 27, cream, "left");
      p.text(date(g), w - margin, loc, 17, gold, "right");
    } else {
      p.text(g.port, margin - 2, loc - size * 0.81, size, cream, "left");
      const y = loc - 1;
      p.icon(g.port === "Colombo" ? "moon" : "sun", margin + 12, y, 23);
      p.small(sky[g.port], margin + 34, y + 1, 14, gold, "left", 1.6);
      const dx = margin + { Bombay: 96, Goa: 125, Colombo: 134 }[g.port];
      p.diamond(dx, y, 5);
      p.text(
        date(g),
        dx + 16,
        y + 1,
        20,
        cream,
        "left",
        "EB Garamond",
        0,
        400,
        (mobile ? w - margin : margin + 238) - dx - 16,
      );
    }
    c.shadowBlur = 0;
    const bw = mobile ? Math.min(162, w * 0.32) : w < 1000 ? 178 : 222,
      bh = mobile ? 56 : compact ? 54 : 66;
    const bx = w - margin - bw,
      by = h - bottom - bh + (compact ? 3 : 8);
    const lowerY = by + bh / 2 - (mobile ? 9 : 12);
    const actions: [Icon, Panel][] = [
      ["market", "Market"],
      ["tavern", "Tavern"],
      ["cargo", "Cargo"],
      ["journal", "Journal"],
      ["court", "Court"],
      ["coin", "Bank"],
      ["warehouse", "Warehouse"],
    ];
    const area = Math.min(
      (twoRows ? 4 : 7) * 102,
      bx - margin - (mobile ? 7 : 255),
    );
    const actionStart = bx - area - (mobile ? 7 : 12);
    actions.forEach(([key, name], index) => {
      const upper = twoRows && index >= 4;
      const count = twoRows ? (upper ? 3 : 4) : 7;
      const gap = area / count;
      const x = actionStart + gap * ((upper ? index - 4 : index) + 0.5);
      const cy = lowerY - (upper ? rowGap : 0);
      const label =
        name === "Court"
          ? courts[g.port].seat
          : name === "Cargo"
            ? "Inventory"
            : name;
      const r = Math.min(gap * 0.41, compact ? 18 : mobile ? 21 : 27);
      const hot = p.hit(
        name,
        x - gap / 2,
        cy - r - 4,
        gap,
        Math.min(rowGap, 2 * r + 31),
        () => this.open(name),
      );
      p.ring(
        x,
        cy,
        r,
        hot ? cream : "#eac483ce",
        hot ? "#54422f" : "#101826d9",
      );
      p.ring(x, cy, r - 3, "#dcaf6544");
      p.icon(key, x, cy, r, hot ? cream : gold);
      if (name === "Tavern" && (g.morale < 100 || localWork(g).length)) {
        const dx = x + r * 0.74,
          dy = cy - r * 0.74;
        p.ring(dx, dy, 8, ink, gold);
        p.text("!", dx, dy + 1, 14, ink, "center", "Assistant", 0, 600);
      }
      p.text(
        label,
        x,
        cy + r + (compact ? 12 : 15),
        gap < 53 ? 12 : gap < 70 ? 14 : mobile ? 15 : 18,
        cream,
        "center",
        "EB Garamond",
        0.25,
        500,
        gap - 2,
      );
    });
    const atlasY = stacked ? by - rowGap : by,
      atlasH = stacked ? bh + rowGap : bh;
    const hot = p.hit("Atlas", bx, atlasY, bw, atlasH, () =>
      this.open("Atlas"),
    );
    const fill = c.createLinearGradient(0, atlasY, 0, atlasY + atlasH);
    fill.addColorStop(0, hot ? "#ffedbd" : "#f7d99f");
    fill.addColorStop(0.5, hot ? "#fbd591" : "#e7bf79");
    fill.addColorStop(1, "#c59046");
    p.frame(bx - 3, atlasY - 3, bw + 6, atlasH + 6, "#16171b", gold, 10);
    p.frame(bx, atlasY, bw, atlasH, fill, "#fff0be", 8);
    p.frame(
      bx + 4,
      atlasY + 4,
      bw - 8,
      atlasH - 8,
      "transparent",
      "#81582a",
      6,
    );
    p.icon(
      "compass",
      bx + bw * (stacked ? 0.5 : 0.19),
      atlasY + atlasH * (stacked ? 0.37 : 0.5),
      stacked ? 55 : bw * 0.188,
      "#3f2917",
    );
    p.text(
      mobile ? "Atlas" : "Open Atlas",
      bx + bw * (stacked ? 0.5 : 0.61),
      atlasY + atlasH * (stacked ? 0.75 : 0.5) + 1,
      stacked ? 19 : mobile ? 14 : w < 1000 ? 16 : 19,
      "#322012",
      "center",
      "Cinzel",
      mobile ? 0 : 0.5,
      600,
    );
    // Companion interaction follows the painting's eye through portrait crops.
    const scale = Math.max(w / 1672, h / 941),
      cx = Math.min(955, 1672 - w / scale / 2),
      cy0 = Math.min(471, 941 - h / scale / 2);
    const ex = w / 2 + (962 - cx) * scale,
      ey = h / 2 + (226 - cy0) * scale;
    const ax =
        this.lostSave && compact && w < 500
          ? w - margin - 48
          : Math.max(margin + 47, ex - 44 * scale),
      ay = Math.max(
        this.lostSave && this.view === "Harbor" ? (mobile ? 190 : 168) : 0,
        top + (mobile ? 96 : 69),
        ey + 175 * scale,
      );
    const glow = p.hit("Dragon", ax - 62, ay - 24, 124, 48, () =>
      this.open("Dragon"),
    );
    if (ey > top + 45)
      p.hit(
        "Asha",
        ex - 119 * scale,
        ey - 45 * scale,
        255 * scale,
        143 * scale,
        () => this.open("Dragon"),
      );
    if (!compact || ey > top + 45) {
      p.frame(
        ax - 47,
        ay - 14,
        94,
        28,
        glow ? "#503b2c" : "#0b1421dc",
        gold,
        6,
      );
      p.diamond(ax - 47, ay, 9);
      p.diamond(ax + 47, ay, 9);
      p.text("Asha", ax, ay + 1, 16, cream, "center", "Cinzel", 1, 600);
    }
  }
  private panel(p: Paint, name: Exclude<Panel, "Cargo" | "Market" | "Tavern">) {
    const { w, h, c } = p,
      g = this.game;
    const pw = Math.min(525, w - 24),
      ph = Math.min(466, h - 18),
      x = (w - pw) * (this.cityRoom && w >= 850 ? 0.83 : 0.5),
      y = (h - ph) * (this.cityRoom && h > w ? 0.84 : 0.5);
    const left = x + 21,
      right = x + pw - 21,
      mid = x + pw / 2;
    c.fillStyle = this.cityRoom ? "#09091538" : "#030814a8";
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
