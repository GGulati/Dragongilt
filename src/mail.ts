import { type Game, date } from "./game";
import {
  milestone,
  openLetter,
  rewardText,
  standing,
  type Quest,
} from "./quests";
import { Paint, ink, cream, gold, silver } from "./paint";

function seal(p: Paint, x: number, y: number, r: number) {
  const c = p.c;
  const wax = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 2, x, y, r);
  wax.addColorStop(0, "#c94e34");
  wax.addColorStop(1, "#761b19");
  c.save();
  c.shadowColor = "#35120499";
  c.shadowBlur = r * 0.3;
  c.shadowOffsetY = 2;
  c.fillStyle = wax;
  c.beginPath();
  for (let i = 0; i < 60; i++) {
    const angle = (i * Math.PI) / 30;
    const radius =
      r * (1 + 0.04 * Math.cos(9 * angle) + 0.03 * Math.sin(5 * angle));
    c.lineTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
  }
  c.closePath();
  c.fill();
  c.restore();
  p.ring(x, y, r * 0.82, "#e09a61");
  p.icon("dragon", x, y, r * 1.35, "#ffcf88");
}

// Cargo opens the sealed packet for inspection. Only the explicit second
// action breaks the seal and writes the failure to the Journal.
export class Mail {
  private selected?: Quest;
  constructor(
    private redraw: () => void,
    private change: () => void,
  ) {}
  reset() {
    this.selected = undefined;
  }
  letters(g: Game) {
    return g.quests.active.filter((q) => q.dispatch?.good === null);
  }
  banner(
    p: Paint,
    letters: Quest[],
    x: number,
    y: number,
    width: number,
    h: number,
  ) {
    const cy = y + h / 2;
    const over = p.hit("Sealed letters", x, y, width, h, () => {
      this.selected = letters[0];
      this.redraw();
    });
    p.frame(
      x + 9,
      y + 4,
      width - 18,
      h - 8,
      over ? "#fcdfaa" : "#efd4a1",
      "#ac7242",
    );
    seal(p, x + 39, cy, Math.min(18, h * 0.36));
    p.text(
      letters.length === 1
        ? "Sealed letter · " + letters[0].dispatch!.to
        : letters.length + " sealed letters",
      x + 67,
      cy,
      20,
      ink,
      "left",
      "EB Garamond",
      0,
      400,
      width - 130,
    );
    p.icon("arrow", x + width - 39, cy, 21, ink);
  }
  draw(p: Paint, g: Game) {
    const q = this.selected;
    if (!q) return false;
    const letters = this.letters(g);
    const m = milestone(q),
      d = q.dispatch!;
    const read = q.intelligence;
    const w = Math.min(p.w - 24, 420),
      h = Math.min(p.h - 18, 494);
    const mid = p.w / 2,
      x = mid - w / 2,
      y = (p.h - h) / 2,
      end = y + h - 16;
    const compact = h < 420;
    const back = () => {
      this.reset();
      this.redraw();
    };
    p.c.fillStyle = "#030811bf";
    p.c.fillRect(0, 0, p.w, p.h);
    p.hit("Backdrop", 0, 0, p.w, p.h, back);
    p.hit("Letter", x, y, w, h, () => {});
    p.frame(x, y, w, h, ink, gold, 12);
    const many = !read && letters.length > 1;
    if (many) {
      for (const dir of [-1, 1])
        p.button(
          dir < 0 ? "‹" : "›",
          dir < 0 ? x + 12 : x + w - 56,
          y + 10,
          44,
          44,
          () => {
            this.selected =
              letters[
                (letters.indexOf(q) + dir + letters.length) % letters.length
              ];
            this.redraw();
          },
        );
    }
    p.text(
      q.title,
      mid,
      y + 33,
      24,
      gold,
      "center",
      "EB Garamond",
      0,
      400,
      w - (many ? 126 : 32),
    );
    const top = y + 63,
      ph = h - (compact ? 206 : 235);
    const left = x + 18,
      right = x + w - 18;
    const paper = p.c.createLinearGradient(0, top, 0, top + ph);
    paper.addColorStop(0, "#d7ac73");
    paper.addColorStop(0.46, "#fff1cd");
    paper.addColorStop(1, "#e2ba81");
    p.frame(left, top, w - 36, ph, paper, "#a87540", 6);
    const line = (s: string, cy: number, size = 16, color = silver) =>
      p.text(s, mid, cy, size, color, "center", "Assistant", 0, 600, w - 52);
    if (read) {
      p.small(
        "Private correspondence",
        mid,
        top + ph * 0.16,
        12,
        "#77201a",
        "center",
        1.1,
      );
      const notes: Record<string, string> = {
        Indigo: "“The sailmakers want a deeper blue.”",
        Pepper: "“The spice brokers are buying quietly.”",
        Cinnamon: "“There’s a wedding at the palace.”",
        Chrysalisk: "“The kiln fires will burn all night.”",
      };
      const note = notes[read[0].split(" · ")[0]];
      if (note)
        p.text(
          note,
          mid,
          top + ph * 0.335,
          compact ? 16 : 20,
          "#683821",
          "center",
          "EB Garamond",
          0,
          400,
          w - 53,
        );
      read.forEach((s, i) =>
        line(s, top + ph * (0.53 + i * 0.165), compact ? 16 : 19, ink),
      );
    } else {
      const center = top + ph * 0.48;
      p.line(left, top + 5, mid, center + 6, "#a2784c");
      p.line(right, top + 5, mid, center + 6, "#a2784c");
      p.line(left, top + ph - 4, mid - 48, center - 8, "#aa7c444d");
      p.line(right, top + ph - 4, mid + 48, center - 8, "#aa7c444d");
      line(d.from + "  →  " + d.to, top + ph * 0.15, 17, ink);
      seal(p, mid, center, Math.min(ph * 0.225, 44));
      line(
        (q.due !== undefined
          ? "By " + date({ day: q.due }, false)
          : "Untimed") +
          "  ·  Fee " +
          rewardText(m.rewards),
        top + ph * 0.85,
        16,
        ink,
      );
    }
    const penalty = standing(m, true);
    const step = compact ? 21 : 28;
    const cy = end - 55 - step * 1.5;
    line(
      read
        ? "The seal is broken. The job has failed."
        : "Inside · A merchant’s price forecast",
      cy - step,
      16,
      gold,
    );
    line(
      read
        ? "Forecast saved in Journal history."
        : q.intro
          ? "Opening ends this story and forfeits the fee."
          : "Opening fails the job and forfeits the fee.",
      cy,
      15,
      cream,
    );
    line(
      "Trust  ·  " +
        d.from +
        " " +
        penalty.origin +
        "  ·  " +
        d.to +
        " " +
        penalty.destination,
      cy + step,
      15,
      "#ffb88c",
    );
    p.button(
      read ? "Back to cargo" : "Keep sealed",
      left,
      end - 44,
      read ? w - 36 : (w - 44) / 2,
      44,
      back,
      true,
    );
    if (!read)
      p.button("Break seal", mid + 4, end - 44, (w - 44) / 2, 44, () => {
        if (openLetter(g, q.id, m.id)) this.change();
      });
    return true;
  }
}
