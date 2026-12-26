import type { AtlasArt } from "./chart";
import { drawSeal, type Stamp } from "./seal";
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
export type Offer = {
  job: Definition;
  topic?: Topic;
  openedAt: number;
  stamp?: Stamp;
};

const red = "#812c21",
  brown = "#422716",
  blue = "#173c52",
  tan = "#ab783c",
  sea = "#073137";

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
  const { office, signer } = job.sender ?? {
    office: "Harbour office",
    signer: "R. Naik",
  };
  return {
    title: job.title,
    arrival: d.kind === "arrival" ? d.description : undefined,
    office,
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
          ? "Sealed dispatch"
          : "Petition",
    message:
      job.intro ??
      cargo?.description ??
      "Please bring this shipment to the destination below.",
    fee: rewardText(m.rewards),
    reason: blocked(g, m),
    trip: route(g, d.to),
  };
}
type Commission = ReturnType<typeof commission>;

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
      if (h >= 540) p.diamond(20, 20, 4, tan);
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
  letter?: { city: string; open: () => void },
) {
  const style = letter ? "italic" : 400;
  let size = maxSize,
    lines: string[];
  do {
    p.c.font = style + " " + size + 'px "EB Garamond"';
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
      letter ? blue : brown,
      "left",
      "EB Garamond",
      0,
      style,
      w,
    );
    if (!letter) return;
    const index = l.indexOf(letter.city);
    if (index < 0) return;
    const start = x + p.c.measureText(l.slice(0, index)).width;
    const width = p.c.measureText(letter.city).width;
    const hot = p.hit(
      "Map " + letter.city,
      start - 6,
      cy - 18,
      width + 12,
      36,
      letter.open,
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

function signature(
  c: CanvasRenderingContext2D,
  name: string,
  right: number,
  y: number,
  maxWidth: number,
  size: number,
) {
  c.save();
  c.font = size + 'px "Pinyon Script"';
  c.fillStyle = blue;
  c.textAlign = "left";
  c.textBaseline = "middle";
  const width = Math.min(c.measureText(name).width, maxWidth - 22);
  c.translate(right - 1.08 * width, y + width * 0.025 - size * 0.1);
  c.rotate(-0.05);
  c.fillText(name, 0, 0, width);

  // A tapered pen stroke underneath the name, with a loop on the return.
  c.translate(0, size * 0.48);
  c.scale(width / 100, size / 32);
  c.beginPath();
  c.moveTo(-5, 2);
  c.bezierCurveTo(16, -4, 74, 5, 108, -2);
  c.bezierCurveTo(97, 7, 58, 9, 65, 3);
  c.bezierCurveTo(70, -1, 98, 4, 104, 6);
  c.bezierCurveTo(90, 3, 71, 1, 67, 4);
  c.bezierCurveTo(63, 7, 92, 5, 103, 0);
  c.bezierCurveTo(69, 6, 17, -2, -5, 2);
  c.fill();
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
  stamp?: Stamp,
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
  const small = ph < (spread ? 340 : 590);
  paper(p, wash, x, y, pw, ph);
  if (spread) p.line(mid, y + 24, mid, y + ph - 24, "#aa754886");
  const bottom = y + ph;
  const buttonH = small ? 44 : 54,
    buttonY = bottom - buttonH - (small ? 20 : 30);
  const rowH = spread
    ? Math.min(53, (buttonY - y - 34) / 4)
    : Math.min(50, ph * 0.083);
  const signedHeight = spread ? (small ? 60 : 76) : ph * 0.122;
  const rows = spread
    ? y + (buttonY - y - 4 * rowH) / 2
    : buttonY - signedHeight - 4 * rowH;
  const letterBottom = spread ? bottom - signedHeight : rows;
  const headH = Math.max(35, Math.min(106, (letterBottom - y) * 0.31));
  const headWidth = col - headH * 0.7;
  const compactHeader = headH < 42;
  if (headH >= 60)
    p.text(
      a.office.toUpperCase(),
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
  if (!compactHeader)
    p.text(
      a.heading,
      left,
      y + headH * (headH >= 60 ? 0.76 : 0.62),
      small ? 16 : 20,
      blue,
      "left",
      "Cinzel",
      0.5,
      600,
      headWidth,
    );
  const rule = y + headH;
  p.line(left, rule, end, rule, tan);
  p.line(left, rule + 3, end, rule + 3, tan);
  const gap = letterBottom - rule;
  p.text(
    a.title,
    compactHeader ? left + headWidth / 2 : center,
    compactHeader ? y + headH * 0.64 : rule + gap * 0.17,
    Math.max(16, Math.min(38, gap * 0.18)),
    blue,
    "center",
    "EB Garamond",
    0,
    "italic",
    compactHeader ? headWidth : col,
  );
  const greeting = gap > 138;
  if (greeting)
    p.text(
      "Captain,",
      left,
      rule + gap * 0.35,
      small ? 18 : 21,
      blue,
      "left",
      "EB Garamond",
      0,
      "italic",
      col,
    );
  const messageY = rule + (compactHeader ? 6 : gap * (greeting ? 0.44 : 0.32));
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
      a.to +
        (a.due === undefined ? " at your leisure" : " by " + dateLabel(a.due)),
    ],
    [
      "cargo",
      "Entrusted",
      a.kg
        ? a.item +
          (small || col < 260
            ? " (" + a.kg + " kg)"
            : " weighing " + a.kg + " kg")
        : a.item,
    ],
    [
      "deposit",
      a.deposit ? "Refundable deposit" : "Deposit",
      a.deposit ? money(a.deposit) : "None",
    ],
    ["fee", "Reward", a.fee],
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
    p.line(start, cy + rowH / 2, right, cy + rowH / 2, "#93673570");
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
    const size = i === 3 ? Math.min(25, rowH * 0.74) : small ? 18 : 20;
    p.text(
      value,
      right - 24,
      cy + 1,
      size,
      blue,
      "right",
      "EB Garamond",
      0,
      "italic",
      right - start - labelW - 28,
    );
    if (i === 0) p.icon("atlas", right - 8, cy, 19, red);
    else {
      p.ring(right - 8, cy, 7, red);
      p.text(
        "i",
        right - 8,
        cy,
        14,
        blue,
        "center",
        "EB Garamond",
        0,
        "italic",
      );
    }
  });
  const sy = (spread ? bottom - 7 : buttonY + 2) - signedHeight / 2;
  p.text(
    "Signed,",
    left,
    sy,
    small ? 16 : 19,
    blue,
    "left",
    "EB Garamond",
    0,
    "italic",
  );
  const signatureSize = Math.min(small ? 25 : 34, signedHeight * 0.5);
  signature(c, a.signer, end, sy, col - 68, signatureSize);
  const bw = right - start;
  if (stamp) {
    const cx = (start + right) / 2,
      cy = buttonY + buttonH / 2;
    for (const dir of [-1, 1]) {
      p.line(cx + dir * 72, cy, cx + dir * (bw / 2 - 10), cy, tan);
      p.diamond(cx + dir * 72, cy, 5, red);
    }
    p.small("Accepted", cx, cy, 16, red, "center", 2.5);
    drawSeal(
      p,
      end - headH * 0.33,
      y + headH * 0.58,
      Math.min(34, headH * 0.31),
      stamp.elapsed,
    );
    return;
  }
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
  atlasArt: AtlasArt,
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
  drawMap(new Paint(c, mw, mapH, ""), atlasArt, g.port, a.to);
  c.restore();
  if (split) p.line(mw, top, mw, h, gold);
  else p.line(0, y, w, y, gold);
  const compact = height < 245;
  const badgeW = Math.min(mw - 26, 322);
  const by = split ? top + mh - 30 : y - 3;
  p.frame((mw - badgeW) / 2, by - 21, badgeW, 42, "#0c3f41", gold, 11);
  p.text(
    trip.days + (trip.days === 1 ? " day" : " days") + " in flight",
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
  if (contentH >= 105)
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
    p.small(
      label,
      cx,
      at(contentH < 105 ? 0.15 : 0.32),
      12,
      gold,
      "center",
      1.4,
    );
    p.text(
      value,
      cx,
      at(contentH < 105 ? 0.45 : compact ? 0.5 : 0.46),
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
  p.pair(
    "Weather",
    trip.wind,
    left,
    left + width,
    at(compact ? 0.81 : 0.76),
    16,
    cream,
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
  const width = Math.min(420, w - 28);
  const short = h < 440;
  const height = Math.min(topic === "fee" ? 305 : 371, h - (short ? 60 : 82));
  const x = (w - width) / 2,
    y = (h - height + (short ? 52 : 44)) / 2,
    mid = w / 2;
  const kg = load(g) + a.kg;
  const reputation = g.quests.reputation[g.port];
  const total = g.cash - a.deposit;
  const details = {
    deposit: {
      title: "Deposit",
      body: a.deposit
        ? "The guild takes " +
          depositRate(reputation) +
          "% of the cargo’s value as surety. Deliver on time and every rupee comes back to you. Miss the deadline and the guild keeps it."
        : a.kg
          ? "Your word carries weight in " +
            g.port +
            ". The guild will release the cargo on your promise alone."
          : "The sender asks for your word alone. No silver changes hands.",
      rows: [
        ["Current balance", money(g.cash)],
        ["Refundable deposit", a.deposit ? "−" + money(a.deposit) : "None"],
        total < 0
          ? ["Shortfall", money(-total)]
          : ["After signing", money(total)],
      ],
    },
    cargo: {
      title: a.item,
      body: a.mail
        ? "The seal is your bond. Break it and you lose the reward and reputation in both ports."
        : a.kg
          ? "The guild supplies the goods. They’re yours to carry, never to sell. " +
            (a.trip.kg
              ? "Allow " + a.trip.kg + " kg for provisions before you fly."
              : "You have provisions for the flight.")
          : "The chart travels in your Journal. Meet Vara at The Pepper Pot in Goa.",
      rows: [
        ["Currently aboard", load(g) + " kg"],
        ["Entrusted cargo", a.kg ? "+" + a.kg + " kg" : "No weight"],
        ["After loading", kg + " / " + capacity + " kg"],
      ],
    },
    fee: {
      title: "Reward",
      body: a.arrival
        ? "You earn this reward when you land in " +
          a.to +
          ". The next stage has its own terms."
        : "Deliver at the " +
          a.to +
          " tavern by the end of " +
          dateLabel(a.due) +
          ". The reward is fixed, even if prices change." +
          (a.deposit ? " You also get your deposit back." : ""),
      rows: [["Reward", a.fee]],
    },
  };
  const { title, body, rows } = details[topic];
  const b = y + height - (short ? 51 : 61),
    step = short ? 22 : 31;
  const last = b - (short ? 18 : 29),
    first = last - step * (rows.length - 1);
  const start = y + (short ? 40 : 62);
  const left = x + 22,
    right = x + width - 22;
  p.frame(x, y, width, height, "#f9e7c2", tan, 12);
  p.text(title, mid, y + (short ? 19 : 32), short ? 23 : 27, red);
  p.line(left, start - 4, right, start - 4, tan);
  paragraph(
    p,
    body,
    left,
    (first - 16 + start) / 2,
    right - left,
    first - start - 21,
    short ? 17 : 20,
  );
  p.line(left, last - step / 2, right, last - step / 2, tan);
  rows.forEach(([l, v], i) =>
    p.pair(
      l,
      v,
      left,
      right,
      first + i * step,
      short ? 15 : 17,
      brown,
      i === rows.length - 1
        ? (total < 0 && topic === "deposit") ||
          (kg > capacity && topic === "cargo")
          ? red
          : "#14584b"
        : blue,
      0.56,
    ),
  );
  p.button("Back to contract", x + 20, b, width - 40, 44, back);
}

export function contractView(
  p: Paint,
  g: Game,
  art: HTMLImageElement,
  atlasArt: AtlasArt,
  offer: Offer,
  back: () => void,
  inspect: (t: Topic) => void,
  sign: () => void,
) {
  const { c, w, h } = p,
    top = h < 600 ? 54 : 70;
  const a = commission(g, offer.job);
  if (offer.topic === "route") chart(p, g, atlasArt, a, top, back);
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
      documentView(
        p,
        atlasArt.image("wash"),
        a,
        top,
        inspect,
        () => {
          // A second tap on the bottom Read button must not sign a new offer.
          if (performance.now() - offer.openedAt >= 320) sign();
        },
        offer.stamp,
      );
  }
  const left = Math.max(13, (w - 900) / 2),
    right = w - left;
  if (offer.stamp) {
    // The signed page is a receipt. Disable every underlying term and link.
    p.hits.length = 0;
    p.small(g.port + ", " + date(g), right, top / 2, 13, cream, "right", 1.3);
    return;
  }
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
  const label = g.port + ", " + date(g);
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
