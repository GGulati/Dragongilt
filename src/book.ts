import { type Paint } from "./paint";

export const ink = "#262435",
  russet = "#86361e",
  sepia = "#58402e",
  verdigris = "#096150",
  carmine = "#a02623";
const gilt = "#d3a45f",
  rule = "#925a34";

// The right leaf keeps its reading width on a phone. Fold the illustrated
// leaf behind it and tuck the current plate above the binding on tall screens.
export class Book {
  private illustrations = new Map<string, HTMLImageElement>();
  plate(
    p: Paint,
    src: string,
    redraw: () => void,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const { c } = p;
    let image = this.illustrations.get(src);
    if (!image) {
      image = new Image();
      image.onload = redraw;
      image.src = "./" + src + ".webp";
      this.illustrations.set(src, image);
    }
    p.frame(x - 4, y - 4, w + 8, h + 8, "#f9e7bf", rule, 3);
    if (!image.naturalWidth) return;
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const iw = w / scale,
      ih = h / scale;
    const focus = src.startsWith("tavern") ? 0.25 : 0.45;
    c.drawImage(
      image,
      (image.naturalWidth - iw) * 0.5,
      (image.naturalHeight - ih) * focus,
      iw,
      ih,
      x,
      y,
      w,
      h,
    );
    p.frame(x, y, w, h, "transparent", "#774320", 0);
    for (const a of [x - 1, x + w + 1])
      for (const b of [y - 1, y + h + 1]) p.diamond(a, b, 5, rule);
  }

  open(
    p: Paint,
    src: string,
    title: string,
    caption: string,
    redraw: () => void,
    close: () => void,
  ) {
    const { c, w, h } = p,
      spread = w >= 820;
    const pw = Math.min(spread ? (w - 62) / 2 : w - 24, 525),
      ph = Math.min(spread ? 570 : 466, h - 20);
    const x = spread ? w / 2 : (w - pw) / 2,
      y = (h - ph) / 2,
      mid = x + pw / 2;
    const start = spread ? x - pw : x,
      span = spread ? pw * 2 : pw;
    c.fillStyle = "#1e0d0636";
    c.fillRect(0, 0, w, h);
    p.hit("Backdrop", 0, 0, w, h, close);
    p.hit("Book", start - 8, y - 8, span + 16, ph + 16, () => {});
    if (!spread && y >= 112) {
      const height = Math.min(194, y - 26),
        width = Math.min(pw * 0.89, height * 2.32);
      c.save();
      c.translate(mid, y - 12);
      c.rotate(-0.025);
      this.plate(p, src, redraw, -width / 2, -height, width, height + 16);
      c.restore();
    }
    // Leather cover, gilt page edges, and the shadow at the sewn spine.
    c.save();
    c.shadowColor = "#180700cb";
    c.shadowBlur = 21;
    c.shadowOffsetY = 9;
    p.frame(start - 9, y - 9, span + 18, ph + 18, "#582519", gilt, 9);
    c.restore();
    for (let k = 6; k > 0; k -= 2)
      p.frame(
        start - k,
        y - k,
        span + 2 * k,
        ph + 2 * k,
        "#d6ad72",
        "#603317",
        5,
      );
    const paper = c.createLinearGradient(start, 0, start + span, 0);
    if (spread) {
      paper.addColorStop(0, "#d7ae78");
      paper.addColorStop(0.04, "#faeac6");
      paper.addColorStop(0.39, "#f8e7bf");
      paper.addColorStop(0.485, "#e5c595");
      paper.addColorStop(0.5, "#8e5d39");
    } else paper.addColorStop(0, "#a2744c");
    paper.addColorStop(spread ? 0.526 : 0.035, "#efd4a4");
    paper.addColorStop(spread ? 0.61 : 0.16, "#fcf0cf");
    paper.addColorStop(0.94, "#fae6bb");
    paper.addColorStop(1, "#d9b57f");
    p.frame(start, y, span, ph, paper, rule, 3);
    for (let i = 0; i < ph - 18; i += 4)
      p.line(x + 11, y + 10 + i, x + pw - 9, y + 10 + i, "#9e642009");
    p.frame(x + 9, y + 8, pw - 18, ph - 16, "transparent", "#9c5c3277", 4);
    if (spread) {
      const cx = start + pw / 2;
      p.frame(
        start + 9,
        y + 8,
        pw - 18,
        ph - 16,
        "transparent",
        "#9c5c3277",
        4,
      );
      p.small("The Monsoon Trade", cx, y + ph * 0.09, 13, russet);
      const height = Math.min(ph * 0.54, pw * 0.7);
      this.plate(p, src, redraw, start + 31, y + ph * 0.17, pw - 62, height);
      p.text(
        title,
        cx,
        y + ph * 0.805,
        Math.min(39, ph * 0.073),
        ink,
        "center",
        "EB Garamond",
        0,
        "italic",
        pw - 52,
      );
      p.text(
        caption,
        cx,
        y + ph * 0.9,
        18,
        russet,
        "center",
        "Assistant",
        0,
        600,
        pw - 54,
      );
      for (let i = 24; i < ph - 8; i += 30)
        p.line(x, y + i - 7, x, y + i + 5, "#572814a6", 1.5);
    }
    if (h > ph + 74) {
      const bx = x + 29;
      c.fillStyle = "#97221d";
      c.beginPath();
      c.moveTo(bx, y + ph + 4);
      c.lineTo(bx + 25, y + ph + 4);
      c.lineTo(bx + 25, y + ph + 38);
      c.lineTo(bx + 12, y + ph + 28);
      c.lineTo(bx, y + ph + 38);
      c.fill();
      p.diamond(bx + 12.5, y + ph + 17, 7, gilt);
    }
    p.text("Journal", mid, y + 36, 42, ink, "center", "Pinyon Script");
    p.line(x + 21, y + 63, x + pw - 21, y + 63, rule);
    p.diamond(mid, y + 63, 6, rule);
    const hot = p.hit("Close", x + pw - 53, y + 10, 44, 44, close);
    p.ring(x + pw - 31, y + 32, 15, rule, hot ? "#c4854d" : "#e7c390");
    p.icon("close", x + pw - 31, y + 32, 19, ink);
    return { left: x + 21, right: x + pw - 21, y: y + 63, bottom: y + ph - 16 };
  }
}
