import { drawMap } from "./atlas";
import {
  type Game,
  date,
  goods,
  load,
  capacity,
  weight,
  money,
  route,
} from "./game";
import { terms, depositRate } from "./freight";
import { Paint, cream, gold } from "./paint";
import {
  blocked,
  deliveryDeadline,
  milestone,
  rewardText,
  type Definition,
} from "./quests";

type Topic = "route" | "cargo" | "deposit" | "fee";
export type Offer = { job: Definition; topic?: Topic; openedAt: number };

const red = "#812c21",
  brown = "#422716",
  blue = "#173c52",
  tan = "#ab783c",
  sea = "#073137";

const guilds = [
  ["Dyers’ guild", "Devi Rao"],
  ["Spice merchants", "K. Menon"],
  ["Cinnamon traders", "M. Perera"],
  ["Crystal workers", "A. Sen"],
];

function commission(g: Game, job: Definition) {
  const m = milestone(job),
    d = m.objective;
  const due = deliveryDeadline(g, m);
  const cargo = d.kind === "delivery" ? d : undefined;
  const good = cargo?.good ?? null;
  const quantity = cargo?.quantity ?? 0;
  const kg = good === null ? 0 : quantity * weight[good];
  const deposit = cargo ? terms(g, cargo).deposit : 0;
  const item =
    good !== null
      ? quantity + " × " + goods[good]
      : cargo
        ? "Sealed letter"
        : "Reef chart";
  const [guild, signer] =
    good !== null
      ? (guilds[good] ?? ["Merchants’ guild", "The factor"])
      : cargo
        ? ["Pilots’ guild", "R. Naik"]
        : ["Registry of pilots", "The clerk"];
  return {
    title: job.title,
    arrival: d.kind === "arrival" ? d.description : undefined,
    guild,
    signer,
    item,
    kg,
    deposit,
    to: d.to,
    due,
    mail: !!cargo && good === null,
    heading:
      good !== null
        ? "Bill of carriage"
        : cargo
          ? "Private dispatch"
          : "Petition",
    message:
      job.intro ??
      cargo?.description ??
      "Please bring this shipment to the destination below.",
    fee: rewardText(m.rewards),
    feeLabel: cargo ? "Delivery fee" : "Arrival fee",
    reason: blocked(g, m),
    trip: route(g, d.to),
  };
}
type Commission = ReturnType<typeof commission>;

function wax(p: Paint, x: number, y: number, r: number) {
  const c = p.c;
  c.save();
  c.translate(x, y);
  c.scale(r / 30, r / 30);
  c.rotate(0.18);
  c.shadowColor = "#341508a0";
  c.shadowOffsetY = 5;
  c.shadowBlur = 7;
  c.fillStyle = "#7c1e17";
  c.fill(
    new Path2D("M-15 19L-28 51L-14 46L-6 58L5 23M0 17L7 54L16 45L29 50L15 17"),
  );
  const color = c.createLinearGradient(0, -31, 0, 32);
  color.addColorStop(0, "#ed6951");
  color.addColorStop(0.5, "#982214");
  color.addColorStop(1, "#5f130f");
  c.fillStyle = color;
  c.fill(
    new Path2D(
      "M-22 -21Q-12 -34 -1 -30Q21 -34 27 -15Q37 2 26 15Q23 31 7 29Q-7 36 -25 21Q-34 14 -29 3Q-34 -11 -22 -21",
    ),
  );
  c.shadowColor = "transparent";
  p.ring(0, 0, 25, "#ff9c6e", "#701e17");
  p.ring(0, 1, 23, "#de6643", "#9d2818");
  for (let i = 0; i < 28; i++) {
    c.rotate(Math.PI / 14);
    p.diamond(0, 20, 1.8, "#f28e62");
  }
  p.icon("dragon", 0, 1, 30, "#570f0c");
  p.icon("dragon", 0, -0.5, 30, "#f89764");
  c.restore();
}

function paper(
  p: Paint,
  wash: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const c = p.c;
  c.save();
  const grad = c.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, "#eccb8e");
  grad.addColorStop(0.33, "#fff1d0");
  grad.addColorStop(0.67, "#ffedc9");
  grad.addColorStop(1, "#f1d49a");
  c.shadowColor = "#000a";
  c.shadowBlur = 22;
  p.frame(x, y, w, h, grad, brown, 4);
  c.shadowColor = "transparent";
  if (wash.naturalWidth) {
    c.save();
    c.globalCompositeOperation = "multiply";
    c.globalAlpha = 0.17;
    c.drawImage(
      wash,
      0,
      wash.naturalHeight / 2,
      wash.naturalWidth,
      wash.naturalHeight / 2,
      x,
      y,
      w,
      h,
    );
    c.restore();
  }
  for (const i of [8, 11])
    p.frame(x + i, y + i, w - 2 * i, h - 2 * i, "transparent", tan, 1);
  for (const dx of [1, -1])
    for (const dy of [1, -1]) {
      c.save();
      c.translate(x + (dx > 0 ? 9 : w - 9), y + (dy > 0 ? 9 : h - 9));
      c.scale(dx, dy);
      c.fillStyle = "#85511e";
      c.fill(new Path2D("M0 0V41Q2 15 18 16Q15 2 41 0H0"));
      c.fillStyle = "#ffdf9d";
      c.fill(new Path2D("M4 4Q13 4 14 14Q4 13 4 4"));
      p.diamond(20, 20, 4, tan);
      c.restore();
    }
  c.restore();
}

function paragraph(
  p: Paint,
  s: string,
  x: number,
  y: number,
  w: number,
  h: number,
  maxSize = 20,
  link?: { city: string; open: () => void },
) {
  let size = maxSize,
    lines: string[];
  do {
    p.c.font = size + 'px "EB Garamond"';
    lines = [];
    for (const word of s.split(" ")) {
      const last = lines.at(-1);
      if (!last || p.c.measureText(last + " " + word).width > w)
        lines.push(word);
      else lines[lines.length - 1] += " " + word;
    }
    if (lines.length * size * 1.16 <= h || size <= 13) break;
    size--;
  } while (true);
  const gap = Math.min(h / lines.length, size * 1.22);
  lines.forEach((l, i) => {
    const cy = y + (i - (lines.length - 1) / 2) * gap;
    p.text(
      l,
      x,
      cy,
      Math.min(size, gap),
      brown,
      "left",
      "EB Garamond",
      0,
      400,
      w,
    );
    if (!link) return;
    const index = l.indexOf(link.city);
    if (index < 0) return;
    const start = x + p.c.measureText(l.slice(0, index)).width;
    const width = p.c.measureText(link.city).width;
    const hot = p.hit(
      "Map " + link.city,
      start - 6,
      cy - 18,
      width + 12,
      36,
      link.open,
    );
    p.line(
      start,
      cy + size * 0.45,
      start + width,
      cy + size * 0.45,
      hot ? red : blue,
    );
  });
}

function italic(
  p: Paint,
  s: string,
  x: number,
  y: number,
  size: number,
  w: number,
) {
  const c = p.c;
  c.save();
  c.fillStyle = blue;
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.font = "italic " + size + 'px "EB Garamond"';
  c.fillText(s, x, y, w);
  c.restore();
}

function dateLabel(due?: number) {
  return due === undefined ? "Untimed" : date({ day: due }, false);
}

// The document reflows into two facing pages in a short landscape viewport.
function documentView(
  p: Paint,
  wash: HTMLImageElement,
  a: Commission,
  top: number,
  inspect: (t: Topic) => void,
  sign: () => void,
) {
  const { w, h, c } = p;
  const spread = w >= 540 && (h < 560 || w > h * 1.24);
  const pw = Math.min(w - 22, spread ? 922 : 484),
    ph = Math.min(h - top - 12, spread ? 530 : 750);
  const x = (w - pw) / 2,
    y = top + (h - top - ph - 12) / 2;
  const pad = Math.min(33, pw * 0.078);
  const mid = w / 2,
    left = x + pad,
    right = x + pw - pad;
  const start = spread ? mid + 18 : left,
    end = spread ? mid - 18 : right;
  const col = end - left,
    center = (end + left) / 2;
  const small = ph < (spread ? 340 : 590),
    tiny = !spread && ph < 470;
  paper(p, wash, x, y, pw, ph);
  if (spread) p.line(mid, y + 24, mid, y + ph - 24, "#aa754886");
  const bottom = y + ph;
  const buttonH = small ? 44 : 54,
    buttonY = bottom - buttonH - (small ? 20 : 30);
  const rowH = spread
    ? Math.min(53, (buttonY - y - 34) / 4)
    : Math.min(50, ph * 0.083);
  const signedHeight = spread ? 0 : tiny ? 0 : ph * 0.122;
  const rows = spread
    ? y + (buttonY - y - 4 * rowH) / 2
    : buttonY - signedHeight - 4 * rowH;
  const letterBottom = spread ? bottom - (small ? 48 : 76) : rows;
  const headH = Math.min(106, (letterBottom - y) * 0.31);
  const headWidth = col - headH * 0.7;
  p.text(
    a.guild.toUpperCase(),
    left,
    y + headH * 0.48,
    small ? 12 : 14,
    red,
    "left",
    "Assistant",
    1.9,
    600,
    headWidth,
  );
  p.text(
    a.heading,
    left,
    y + headH * 0.76,
    small ? 16 : 20,
    blue,
    "left",
    "Cinzel",
    0.5,
    600,
    headWidth,
  );
  wax(p, end - headH * 0.33, y + headH * 0.58, Math.min(34, headH * 0.31));
  const rule = y + headH;
  p.line(left, rule, end, rule, tan);
  p.line(left, rule + 3, end, rule + 3, tan);
  const gap = letterBottom - rule;
  p.text(
    a.title,
    center,
    rule + gap * 0.17,
    Math.min(38, gap * 0.18),
    brown,
    "center",
    "EB Garamond",
    0,
    400,
    col,
  );
  const greeting = gap > 152;
  if (greeting) italic(p, "Captain,", left, rule + gap * 0.35, 21, col);
  const messageY = rule + gap * (greeting ? 0.44 : 0.32);
  paragraph(
    p,
    a.message,
    left,
    (messageY + letterBottom) / 2,
    col,
    letterBottom - messageY,
    small ? 18 : 21,
    { city: a.to, open: () => inspect("route") },
  );
  const fields: [Topic, string, string][] = [
    [
      "route",
      "Route",
      a.to + "  ·  " + (a.due === undefined ? "" : "By ") + dateLabel(a.due),
    ],
    ["cargo", "Entrusted", a.item + "  ·  " + a.kg + " kg"],
    [
      "deposit",
      a.deposit ? "Refundable deposit" : "Deposit",
      a.deposit ? money(a.deposit) : "None",
    ],
    ["fee", a.feeLabel, a.fee],
  ];
  fields.forEach(([topic, label, value], i) => {
    const cy = rows + (i + 0.5) * rowH;
    const hot = p.hit(
      "Explain " + topic,
      start,
      cy - rowH / 2,
      right - start,
      rowH,
      () => inspect(topic),
    );
    if (hot) {
      c.fillStyle = "#9866301c";
      c.fillRect(start, cy - rowH / 2, right - start, rowH);
    }
    c.save();
    c.setLineDash([2, 3]);
    p.line(start, cy + rowH / 2, right, cy + rowH / 2, "#936735a0");
    c.restore();
    const labelW = (right - start) * (i === 2 ? 0.6 : 0.36);
    p.text(
      label,
      start,
      cy,
      small ? 15 : 16,
      brown,
      "left",
      "Assistant",
      0,
      600,
      labelW,
    );
    const size = i === 3 ? 25 : small ? 18 : 20;
    p.text(
      value,
      right - 24,
      cy + 1,
      size,
      blue,
      "right",
      "EB Garamond",
      0,
      400,
      right - start - labelW - 28,
    );
    if (i === 0) p.icon("atlas", right - 8, cy, 19, red);
    else {
      p.ring(right - 8, cy, 7, red);
      italic(p, "i", right - 10, cy, 14, 8);
    }
  });
  if (!tiny) {
    const sy = spread
      ? (letterBottom + bottom) / 2 - 6
      : buttonY - signedHeight / 2;
    italic(p, "Signed,", left, sy, small ? 16 : 19, col * 0.32);
    c.save();
    c.translate(end - col * 0.51, sy);
    c.rotate(-0.08);
    italic(p, a.signer, 5, 0, small ? 23 : 30, col * 0.48);
    p.line(0, small ? 12 : 16, col * 0.51, small ? 10 : 13, blue);
    c.restore();
  }
  const bw = right - start;
  const hot =
    !a.reason && p.hit("Accept & sign", start, buttonY, bw, buttonH, sign);
  const bg = c.createLinearGradient(0, buttonY, 0, buttonY + buttonH);
  bg.addColorStop(0, hot ? "#c55832" : "#a43f2a");
  bg.addColorStop(1, "#651c15");
  p.frame(start, buttonY, bw, buttonH, a.reason ? "#564541" : bg, "#612b1a", 9);
  p.frame(
    start + 4,
    buttonY + 4,
    bw - 8,
    buttonH - 8,
    "transparent",
    "#d99a65",
    6,
  );
  for (const xx of [start + 19, right - 19])
    p.diamond(xx, buttonY + buttonH / 2, 5, cream);
  p.text(
    a.reason || "ACCEPT & SIGN",
    (start + right) / 2,
    buttonY + buttonH / 2,
    a.reason ? 15 : 16,
    cream,
    "center",
    "Assistant",
    a.reason ? 0 : 2,
    600,
    bw - 54,
  );
}

function chart(
  p: Paint,
  g: Game,
  wash: HTMLImageElement,
  a: Commission,
  top: number,
  back: () => void,
) {
  const { c, w, h } = p;
  const split = w >= 540 && (w > h * 1.18 || h < 560);
  const mw = split ? Math.min(w * 0.54, w - 270) : w;
  const mh = split ? h - top : Math.max(130, (h - top) * 0.51);
  const x = split ? mw : 0,
    y = split ? top : top + mh;
  const mid = (x + w) / 2,
    width = Math.min(w - x - 36, 420),
    left = mid - width / 2;
  const height = Math.min(380, h - y),
    start = y + (h - y - height) / 2;
  const trip = a.trip;
  const arrival = g.day + trip.days;
  c.fillStyle = sea;
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(0, top);
  c.beginPath();
  const mapH = mh - (split ? 55 : 19);
  c.rect(0, 0, mw, mapH);
  c.clip();
  drawMap(new Paint(c, mw, mapH, ""), wash, g.port, a.to);
  c.restore();
  if (split) p.line(mw, top, mw, h, gold);
  else p.line(0, y, w, y, gold);
  const compact = height < 245;
  const badgeW = Math.min(mw - 26, 322);
  const by = split ? top + mh - 30 : y - 3;
  p.frame((mw - badgeW) / 2, by - 21, badgeW, 42, "#0c3f41", gold, 11);
  p.text(
    trip.days +
      (trip.days === 1 ? " day" : " days") +
      " in flight   ·   " +
      trip.risk +
      "% storm risk",
    mw / 2,
    by,
    16,
    cream,
    "center",
    "Assistant",
    0,
    600,
    badgeW - 14,
  );
  const btnY = start + height - (compact ? 49 : 62);
  const contentTop = start + (split ? 6 : 22);
  const contentH = btnY - contentTop;
  const at = (v: number) => contentTop + contentH * v;
  p.text(
    g.port + "  →  " + a.to,
    mid,
    at(0.14),
    compact ? 21 : 29,
    cream,
    "center",
    "EB Garamond",
    0,
    400,
    width,
  );
  const columns = [
    ["Arrival", dateLabel(arrival)],
    ["Due", dateLabel(a.due)],
    ["Reward", a.fee],
  ];
  columns.forEach(([label, value], i) => {
    const cx = left + ((i + 0.5) * width) / 3;
    p.small(label, cx, at(0.32), 12, gold, "center", 1.4);
    p.text(
      value,
      cx,
      at(0.46),
      compact ? 19 : 23,
      cream,
      "center",
      "EB Garamond",
      0,
      400,
      width / 3 - 5,
    );
  });
  if (!compact) p.line(left, at(0.56), left + width, at(0.56), "#ffdb9170");
  const info = (s: string, y: number, col = cream) =>
    p.text(
      s,
      mid,
      at(y),
      compact ? 14 : 16,
      col,
      "center",
      "Assistant",
      0,
      600,
      width,
    );
  if (contentH < 130) {
    info(trip.wind + "  ·  " + trip.season, 0.8, "#b2ebdd");
    p.button("Back to contract", left, btnY, width, 44, back);
    return;
  }
  info(trip.wind + "  ·  " + trip.season, 0.665, "#b2ebdd");
  info(
    trip.kg
      ? "Still needed   ·   " +
          trip.crew +
          (trip.crew === 1 ? " ration  +  " : " rations  +  ") +
          trip.dragon +
          (trip.dragon === 1 ? " goat  ·  " : " goats  ·  ") +
          trip.kg +
          " kg"
      : "Enough food aboard for the planned flight",
    0.79,
  );
  const slack = a.due === undefined ? undefined : a.due - arrival;
  info(
    slack === undefined
      ? "No deadline"
      : slack === 0
        ? "Due on arrival"
        : slack === 1
          ? "One spare day before the deadline"
          : slack + " spare days before the deadline",
    0.915,
    gold,
  );
  p.button("Back to contract", left, btnY, width, 44, back);
}

function explain(
  p: Paint,
  g: Game,
  a: Commission,
  topic: Exclude<Topic, "route">,
  back: () => void,
) {
  const { w, h } = p;
  const width = Math.min(402, w - 28),
    height = Math.min(315, h - 74);
  const x = (w - width) / 2,
    y = (h - height + 44) / 2,
    mid = w / 2;
  const kg = load(g) + a.kg;
  const trust = g.quests.trust[g.port];
  const details = {
    cargo: [
      a.item,
      a.mail
        ? "Keep the seal intact. Opening this letter in Cargo ends the job and costs trust in both cities."
        : a.kg
          ? "The sender supplies the goods. You can’t sell them. " +
            (a.trip.kg
              ? "Leave " +
                a.trip.kg +
                " kg for the extra food this flight needs."
              : "You have enough food for the planned flight.")
          : "The chart travels in your Journal. Meet Vara at The Pepper Pot in Goa.",
      a.kg
        ? "Hold after loading   ·   " + kg + " / " + capacity + " kg"
        : "No cargo space required",
    ],
    deposit: [
      "Deposit",
      a.deposit
        ? "Your trust in " +
          g.port +
          " is " +
          trust +
          ". The guild asks for " +
          depositRate(trust) +
          "% of the goods’ value. Delivery returns the deposit with your fee. If the job expires, you lose the deposit."
        : a.kg
          ? "Your trust in " +
            g.port +
            " is " +
            trust +
            ". The guild will supply the goods without a deposit."
          : "The sender asks for no deposit. Accepting this job costs nothing.",
      g.cash < a.deposit
        ? "Still needed   ·   " + money(a.deposit - g.cash)
        : "Purse after signing   ·   " + money(g.cash - a.deposit),
    ],
    fee: [
      a.feeLabel,
      a.arrival
        ? "You earn this payment when you land in " +
          a.to +
          ". The next stage has its own terms."
        : "Deliver at the " +
          a.to +
          " tavern by the end of " +
          dateLabel(a.due) +
          ". The fee is fixed, even if prices change." +
          (a.deposit ? " You also get your deposit back." : ""),
      "Agreed fee   ·   " + a.fee,
    ],
  };
  const [title, body, note] = details[topic];
  p.frame(x, y, width, height, "#f9e7c2", tan, 12);
  p.text(title, mid, y + 32, 27, red);
  p.line(x + 21, y + 55, x + width - 21, y + 55, tan);
  const b = y + height - 60;
  paragraph(p, body, x + 24, (b + y + 19) / 2, width - 48, height - 160, 20);
  p.text(
    note,
    mid,
    b - 28,
    17,
    blue,
    "center",
    "Assistant",
    0,
    600,
    width - 34,
  );
  p.button("Back to contract", x + 20, b, width - 40, 44, back);
}

export function contractView(
  p: Paint,
  g: Game,
  art: HTMLImageElement,
  wash: HTMLImageElement,
  offer: Offer,
  back: () => void,
  inspect: (t: Topic) => void,
  sign: () => void,
) {
  const { c, w, h } = p,
    top = h < 600 ? 54 : 70;
  const a = commission(g, offer.job);
  if (offer.topic === "route") chart(p, g, wash, a, top, back);
  else {
    if (art.naturalWidth) {
      const scale = Math.max(w / art.naturalWidth, h / art.naturalHeight);
      c.drawImage(
        art,
        (w - art.naturalWidth * scale) / 2,
        0,
        art.naturalWidth * scale,
        art.naturalHeight * scale,
      );
    }
    c.fillStyle = "#2a100ad1";
    c.fillRect(0, 0, w, h);
    if (offer.topic) explain(p, g, a, offer.topic, back);
    else
      documentView(p, wash, a, top, inspect, () => {
        // A second tap on the bottom Read button must not sign a new offer.
        if (performance.now() - offer.openedAt >= 320) sign();
      });
  }
  const left = Math.max(13, (w - 900) / 2),
    right = w - left;
  const bw = offer.topic ? 114 : 82;
  const hot = p.hit("Back", left, top / 2 - 22, bw, 44, back);
  p.frame(
    left,
    top / 2 - 20,
    bw,
    40,
    hot ? "#334154" : "#0b1523da",
    "#e3c89996",
    10,
  );
  p.small(
    offer.topic ? "‹ Contract" : "‹ Jobs",
    left + bw / 2,
    top / 2,
    13,
    cream,
    "center",
    1.4,
  );
  const label = g.port + "  ·  " + date(g);
  if (!offer.topic) {
    const over = p.hit(
      "Departure city",
      right - 190,
      top / 2 - 22,
      190,
      44,
      () => inspect("route"),
    );
    p.icon("atlas", right - 171, top / 2, 20, over ? cream : gold);
    p.line(
      right - 155,
      top / 2 + 12,
      right,
      top / 2 + 12,
      over ? cream : "#f5da9eb0",
    );
  }
  p.text(
    label.toUpperCase(),
    right,
    top / 2,
    13,
    cream,
    "right",
    "Assistant",
    1.3,
    600,
    156,
  );
}
