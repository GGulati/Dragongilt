import { goods } from "./world";
import { crest } from "./crest";
export const gold = "#edca83",
  silver = "#dbe7f0",
  cream = "#fff3d9",
  ink = "#111925";
export const paths = {
  Grain:
    "M12 22V6M12 8Q7 4 12 1Q17 4 12 8M12 12Q5 11 5 6Q12 7 12 12Q19 11 19 6Q12 7 12 12M12 18Q4 17 4 12Q12 13 12 18Q20 17 20 12Q12 13 12 18",
  Cotton:
    "M7 15C0 14 1 5 7 6C8 0 16 0 17 6C24 5 24 14 17 15M12 19V22M12 19Q4 19 3 13Q10 13 12 19Q20 19 21 13Q14 13 12 19ZM12 16Q8 10 12 7Q16 10 12 16",
  Cloth:
    "M4 6L17 2Q22 1 22 6L8 11Q8 5 4 6Q1 7 3 11L5 21L20 16L18 8M5 17L19 12M6 13L15 10",
  Iron: "M2 13L13 6L20 6L22 12L11 19H2ZM2 13H10L20 6M10 13L11 19M6 10H14",
  court:
    "M2 21H22M4 18H20M5 18V10H19V18M9 11V18M15 11V18M2 9L12 2L22 9ZM12 5V6",
  warehouse: "M2 10L12 3L22 10M4 9V21H20V9M8 21V12H16V21M8 15H16M8 18H16",
  tavern:
    "M4 8h13v11q0 2-2 2H6q-2 0-2-2ZM17 10h3q2 0 2 2v3q0 3-5 3M8 11v7m5-7v7M4 8a2.7 2.7 0 0 1 2-5 4 4 0 0 1 7 0 3.3 3.3 0 0 1 4 5",
  letter: "M2 5h20v14H2zM2 5l10 8L22 5M2 19l7-8m13 8-7-8",
  Indigo:
    "M9 2h6v3H9zM10 5v3l-5 4v7l2 3h10l2-3v-7l-5-4V5M5 13q3-2 7 0t7 0M12 14.5q-4.5 5 0 5t0-5Z",
  Pepper:
    "M7 3q7 0 8 7M10 6q6-5 12-3-3 6-10 4M12 6l-4 4M10 7l2 4M8 8a3 3 0 1 0 .01 6A3 3 0 0 0 8 8ZM15 9a3 3 0 1 0 .01 6A3 3 0 0 0 15 9ZM5 15a3 3 0 1 0 .01 6A3 3 0 0 0 5 15ZM12 16a3 3 0 1 0 .01 6A3 3 0 0 0 12 16ZM19 15a2.5 2.5 0 1 0 .01 5A2.5 2.5 0 0 0 19 15Z",
  Cinnamon:
    "M3 12 13 2Q17 1 18 6L8 16M8 17 18 7Q23 6 22 11L12 21M7 15q-2-3-3-1t2 3q4 0 2-4t-5-1q-3 3 1 5M12 20q-2-3-3-1t2 3q4-1 1-5t-4 1M9 7l4 4M14 11l4 4",
  Chrysalisk:
    "M8 8l4-6 5 6-1 10-4 4-4-4zM8 8l4 2 5-2M12 10v12M8 12 2 9l2 9 8 4 8-4 2-9-5 3",
  Goats:
    "M9 7Q11 3 17 2Q22 2 22 8Q19 4 13 8M7 8Q5 3 12 2L10 4M9 7L3 15Q3 18 8 17L9 22L12 18Q15 17 16 12M8 11h1M13 8Q20 6 20 15Q14 14 13 8ZM5 15h1",
  market:
    "M3 11v10h18V11M2 9l3-6h14l3 6q-2 5-5 1-2 4-5 0-3 4-5 0-3 4-5-1ZM9 3 7 10M15 3l2 7M12 3v7M8 21v-6h5v6M16 15h2v2h-2z",
  cargo:
    "M2 7l10-5 10 5v11l-10 5-10-5zM2 7l10 5 10-5M12 12v11M7 4.5l10 5v5l2-1v-5l-10-5",
  journal: "M6 3h15v17H6q-5 0-3 3V6q0-3 3-3ZM7 3v17M11 8h6M11 12h4M5 23h15",
  atlas: "M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3ZM8 2v17M16 5v17",
  mute: "M2 9h4l5-5v16l-5-5H2ZM16 9l6 6M16 15l6-6",
  sound: "M2 9h4l5-5v16l-5-5H2ZM15 8q4 4 0 8M18 5q7 7 0 14",
  settings:
    "M10 2h4l.6 2.6 2 .9 2.5-1.2 2.6 3.2-1.6 2.1.4 2.4 2 1.7-1.5 3.8-2.7-.3-1.6 1.7-.1 2.6-4 .8-1.4-2.2-2.3-.6-2.4 1.1-2.8-3 1.1-2.4-.7-2.2L2 11.5l1-4 2.7-.1L7.4 5l.2-1.5ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  close: "M5 5l14 14M19 5 5 19",
  sun: "M1 16h22M5 16a7 7 0 0 1 14 0M12 2v4M4 6l2 2M18 8l2-2M1 11l2 1M23 11l-2 1M5 20h14",
  moon: "M18 17A10 10 0 0 1 8 3a10 10 0 1 0 13 13Z",
  arrow: "M3 12h18M15 6l6 6-6 6",
};
// A cut serif R that stays legible on the smallest market buttons.
const stamp = new Path2D(
  "M-6-7H0.5C7-7 7-0.6 2 0.2L5.7 5.7L7 6V7H2.8L-1 0.8H-2V5.6L-0.3 6V7H-6V6L-5 5.6V-5.6L-6-6ZM-2-5.6V-0.6H-0.7C3-0.6 3-5.6-0.7-5.6Z",
);
export type Icon = keyof typeof paths | "coin" | "dragon" | "compass";
const icons = new Map(
  Object.entries(paths).map(([key, d]) => [key, new Path2D(d)]),
);
export type Hit = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  run: () => void;
  drag?: (x: number) => void;
  cancel?: () => void;
};
export class Paint {
  hits: Hit[] = [];
  constructor(
    public c: CanvasRenderingContext2D,
    public w: number,
    public h: number,
    public hover: string,
  ) {}
  hit(id: string, x: number, y: number, w: number, h: number, run: () => void) {
    this.hits.push({ id, x, y, w, h, run });
    return id === this.hover;
  }
  text(
    value: string,
    x: number,
    y: number,
    size: number,
    color = cream,
    align: CanvasTextAlign = "center",
    font = "EB Garamond",
    spacing = 0,
    style: number | "italic" = 400,
    maxWidth = this.w,
  ) {
    const c = this.c;
    c.font = style + " " + size + 'px "' + font + '"';
    c.letterSpacing = spacing + "px";
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "middle";
    // Saved receipts use plain text. Paint one trailing coin, including on uppercase Atlas buttons.
    const amount = /\bRs ([\d,]+(?:\.\d+)?)$/i.exec(value);
    if (amount) {
      const label = value.slice(0, amount.index) + amount[1];
      const diameter = Math.round(size * 1.1);
      const gap = Math.round(size * 0.2);
      const textWidth = Math.min(
        c.measureText(label).width,
        maxWidth - diameter - gap,
      );
      const width = textWidth + gap + diameter;
      const left =
        align === "center" ? x - width / 2 : align === "right" ? x - width : x;
      c.textAlign = "left";
      c.fillText(label, left, y, textWidth);
      this.icon("coin", left + textWidth + gap + diameter / 2, y, diameter);
      c.textAlign = align;
    } else c.fillText(value, x, y, maxWidth);
    c.letterSpacing = "0px";
  }
  small(
    s: string,
    x: number,
    y: number,
    size = 13,
    color = gold,
    align: CanvasTextAlign = "center",
    space = 2,
  ) {
    this.text(
      s.toUpperCase(),
      x,
      y,
      size,
      color,
      align,
      "Assistant",
      space,
      600,
    );
  }
  line(x: number, y: number, a: number, b: number, color = gold, width = 1) {
    const c = this.c;
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  diamond(x: number, y: number, s: number, color = gold) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.rotate(Math.PI / 4);
    c.fillStyle = color;
    c.fillRect(-s / 2, -s / 2, s, s);
    c.restore();
  }
  ring(x: number, y: number, r: number, stroke: string, bg?: string) {
    const c = this.c;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    if (bg) {
      c.fillStyle = bg;
      c.fill();
    }
    c.lineWidth = 1;
    c.strokeStyle = stroke;
    c.stroke();
  }
  icon(key: Icon, x: number, y: number, size: number, color = gold) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    if (key === "coin") {
      c.scale(size / 24, size / 24);
      c.shadowColor = "transparent";
      const metal = c.createLinearGradient(-6, -10, 6, 10);
      metal.addColorStop(0, "#ffffff");
      metal.addColorStop(0.33, silver);
      metal.addColorStop(0.65, "#a4b1bf");
      metal.addColorStop(0.88, "#edf6ff");
      metal.addColorStop(1, "#93a1b0");
      c.beginPath();
      c.arc(0, 0, 11.4, 0, Math.PI * 2);
      c.fillStyle = metal;
      c.fill();
      c.strokeStyle = "#394554";
      c.lineWidth = 1.2;
      c.stroke();
      this.ring(0, 0, 9.5, "#536273");
      c.fillStyle = "#202a39";
      c.fill(stamp, "evenodd");
    } else if (key === "dragon") {
      c.scale(size / 512, size / 512);
      c.translate(-256, -256);
      c.fillStyle = color;
      c.fill(crest);
    } else if (key === "compass") {
      this.ring(0, 0, size * 0.36, color);
      for (let i = 0; i < 8; i++) {
        const l = size * (i % 2 ? 0.29 : 0.52),
          b = size * 0.078;
        c.rotate(Math.PI / 4);
        c.beginPath();
        c.moveTo(-b, 0);
        c.lineTo(0, -l);
        c.lineTo(b, 0);
        c.lineTo(0, -l * 0.18);
        c.closePath();
        c.strokeStyle = color;
        c.lineWidth = 0.9;
        c.stroke();
        c.lineTo(0, -l);
        c.fillStyle = color;
        c.fill();
      }
    } else {
      c.scale(size / 24, size / 24);
      c.translate(-12, -12);
      c.strokeStyle = color;
      c.lineJoin = "round";
      c.lineCap = "round";
      c.lineWidth = 1.45;
      c.stroke(icons.get(key)!);
    }
    c.restore();
  }
  frame(
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string | CanvasGradient,
    stroke: string,
    cut = 7,
  ) {
    const c = this.c;
    c.beginPath();
    c.moveTo(x + cut, y);
    c.lineTo(x + w - cut, y);
    c.lineTo(x + w, y + cut);
    c.lineTo(x + w, y + h - cut);
    c.lineTo(x + w - cut, y + h);
    c.lineTo(x + cut, y + h);
    c.lineTo(x, y + h - cut);
    c.lineTo(x, y + cut);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = stroke;
    c.lineWidth = 1;
    c.stroke();
  }
  // Lay out label and value independently so a long field cannot move its neighbour.
  pair(
    label: string,
    value: string,
    left: number,
    right: number,
    y: number,
    size = 16,
    labelColor = cream,
    valueColor = gold,
    share = 0.55,
  ) {
    const width = right - left - 8;
    this.text(
      label,
      left,
      y,
      size,
      labelColor,
      "left",
      "Assistant",
      0,
      600,
      width * share,
    );
    this.text(
      value,
      right,
      y,
      size,
      valueColor,
      "right",
      "Assistant",
      0,
      700,
      width * (1 - share),
    );
  }
  badge(
    label: string,
    x: number,
    y: number,
    width: number,
    color = "#a8e0c6",
    fill = "#20383c",
    size = 14,
  ) {
    this.frame(x - width / 2, y - 11, width, 22, fill, fill, 5);
    this.text(
      label,
      x,
      y,
      size,
      color,
      "center",
      "Assistant",
      0,
      700,
      width - 8,
    );
  }
  tabs(
    labels: string[],
    selected: number,
    x: number,
    y: number,
    width: number,
    select: (tab: number) => void,
    count?: number,
  ) {
    const w = width / labels.length;
    this.line(x, y + 42, x + width, y + 42, "#b18c5466");
    labels.forEach((label, i) => {
      const left = x + i * w;
      const hot = this.hit(label, left, y, w, 42, () => select(i));
      if (selected === i)
        this.line(left + 5, y + 41, left + w - 5, y + 41, gold, 3);
      this.text(
        label,
        left + w / 2 - (i === 0 && count !== undefined ? 14 : 0),
        y + 21,
        16,
        selected === i ? gold : hot ? cream : silver,
        "center",
        "Assistant",
        0,
        600,
        w - 6,
      );
      if (i === 0 && count !== undefined)
        this.badge(
          String(count),
          left + w / 2 + 24,
          y + 21,
          25,
          gold,
          "#303b48",
        );
    });
  }
  button(
    label: string,
    x: number,
    y: number,
    w: number,
    h: number,
    run: (() => void) | null,
    primary = false,
    id = label,
  ) {
    if (run) this.hits.push({ id, x, y, w, h, run });
    const hot = run && this.hover === id;
    const c = this.c,
      g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, hot ? "#ffedbd" : "#f6d797");
    g.addColorStop(1, hot ? "#edc779" : "#ce994b");
    this.frame(
      x,
      y,
      w,
      h,
      primary && run ? g : hot ? "#39404b" : "#161f2e",
      run ? gold : "#554d45",
      5,
    );
    if (primary && run)
      this.frame(x + 4, y + 4, w - 8, h - 8, "transparent", "#8e6029", 3);
    if (label === "−" || label === "+") {
      const cx = x + w / 2,
        cy = y + h / 2,
        color = run ? cream : "#998e7b";
      this.line(cx - 7, cy, cx + 7, cy, color, 2);
      if (label === "+") this.line(cx, cy - 7, cx, cy + 7, color, 2);
      return;
    }
    this.small(
      label,
      x + w / 2,
      y + h / 2,
      w < 88 ? 12 : 14,
      !run ? "#998e7b" : primary ? ink : cream,
      "center",
      1,
    );
  }
}

// The original sheet has an unused bread illustration at tile 4.
const tileByName = {
  Indigo: 0,
  Pepper: 1,
  Cinnamon: 2,
  Chrysalisk: 3,
  Goats: 5,
  Grain: 6,
  Cotton: 7,
  Cloth: 8,
  Iron: 9,
};

// Share the same sprite sheets and medallions across Market, Cargo and flight.
export class GoodsArt {
  private sheet = new Image();
  private extra = new Image();
  constructor(redraw: () => void) {
    this.extra.onload = this.sheet.onload = redraw;
    this.extra.src = "./goods-extra.webp";
    this.sheet.src = "./goods.webp";
  }

  draw(p: Paint, i: number, x: number, y: number, r: number) {
    const { c } = p;
    const tileId = tileByName[goods[i]];
    const sheet = tileId < 6 ? this.sheet : this.extra,
      columns = tileId < 6 ? 3 : 2,
      index = tileId < 6 ? tileId : tileId - 6;
    if (sheet.naturalWidth) {
      const tile = sheet.naturalWidth / columns;
      c.save();
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.clip();
      c.drawImage(
        sheet,
        (index % columns) * tile,
        Math.floor(index / columns) * tile,
        tile,
        tile,
        x - r,
        y - r,
        2 * r,
        2 * r,
      );
      c.restore();
    } else {
      p.ring(x, y, r, "#97662b", "#54382c");
      p.icon(goods[i], x, y, r * 1.5, cream);
    }
    p.ring(x, y, r, "#97662b");
    p.ring(x, y, r + 2, "#b28b52a8");
  }
}
