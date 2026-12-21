import { type Game, goods, ports, money } from "./game";
import { rumour } from "./economy";
import { Paint, cream, gold, ink } from "./paint";

export type Page = "Prices" | "Voyages";
const green = "#a8e0c6",
  coral = "#ffbc98",
  muted = "#bdcdd5";
const signed = (n: number) => (n > 0 ? "+" : "") + n.toLocaleString("en-IN");
function seen(day: number) {
  return new Date(Date.UTC(1805, 5, day + 1)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function ledger(
  p: Paint,
  g: Game,
  page: Page,
  show: (page?: Page) => void,
) {
  const w = Math.min(p.w, 690),
    h = Math.min(p.h, 740),
    x = (p.w - w) / 2,
    y = (p.h - h) / 2;
  const short = h < 510,
    narrow = w < 400,
    mid = p.w / 2;
  const left = x + 14,
    right = x + w - 14;
  const rowHeight = Math.min(68, (h - (short ? 171 : 261)) / 6);
  const rows = page === "Prices" ? 6 : Math.max(2, g.books.voyages.length);
  const panelHeight = (short ? 171 : 261) + rowHeight * rows;
  const size = short ? 13 : narrow ? 15 : 17;
  const base = y + (short ? 100 : 154);
  const info = (
    s: string,
    px: number,
    py: number,
    col = muted,
    sz = size,
    align: CanvasTextAlign = "center",
  ) => p.text(s, px, py, sz, col, align, "Assistant");
  p.c.fillStyle = "#090e1bc7";
  p.c.fillRect(0, 0, p.w, p.h);
  p.hit("Backdrop", 0, 0, p.w, p.h, () => show());
  p.hit("Panel", x, y, w, panelHeight, () => {});
  p.frame(x, y, w, panelHeight, ink, gold, 6);
  const btn = Math.min(115, (w - 93) / 2);
  for (const [i, title] of (["Prices", "Voyages"] as const).entries())
    p.button(
      title,
      left + i * (btn + 7),
      y + 9,
      btn,
      42,
      () => show(title),
      page === title,
    );
  p.icon("close", right - 12, y + 29, 23);
  p.hit("Close ledger", right - 40, y + 6, 52, 46, () => show());
  if (!short)
    p.text(
      page === "Prices" ? "Port prices" : "Voyage returns",
      mid,
      y + 83,
      29,
    );
  const width = right - left;
  const item = width * (narrow ? 0.314 : 0.32);
  const col = (width - item) / 3;
  const column = (i: number) => left + item + (i + 0.5) * col;
  const tableTop = base + (short ? 1 : 6);
  const line = (py: number) => p.line(left, py, right, py, "#dabb7d44");
  if (page === "Prices") {
    info(
      rowHeight < 34
        ? "Buy and sell prices in silver rupees"
        : "Silver rupees per lot",
      mid,
      base - (short ? 34 : 39),
      gold,
    );
    info("Last seen", left, tableTop - 3, gold, size, "left");
    ports.forEach((port, i) => {
      const entry = g.books.visits[port];
      const here = g.port === port;
      p.text(
        port,
        column(i),
        tableTop - 11,
        narrow ? 16 : 18,
        here ? gold : cream,
      );
      info(
        entry ? seen(entry.day) : "Unvisited",
        column(i),
        tableTop + 7,
        here ? green : muted,
        short || narrow ? 12 : 14,
      );
    });
    goods.forEach((name, i) => {
      const cy = tableTop + 18 + rowHeight * (i + 0.5);
      line(cy - rowHeight / 2);
      if (!narrow) p.icon(name, left + 11, cy, 20);
      p.text(
        name,
        left + (narrow ? 0 : 29),
        cy,
        narrow ? 16 : 19,
        cream,
        "left",
      );
      ports.forEach((port, j) => {
        const entry = g.books.visits[port];
        if (!entry) {
          info("—", column(j), cy, "#8293a1");
          return;
        }
        const buy = String(entry.buy[i] || "–"),
          sell = String(entry.sell[i]);
        if (rowHeight < 34 && col > 105) {
          p.pair(
            "Buy " + buy,
            "Sell " + sell,
            column(j) - col / 2 + 4,
            column(j) + col / 2 - 4,
            cy,
            13,
            cream,
            green,
            0.48,
          );
        } else {
          const pad = Math.min(43, col / 2 - 5),
            dy = Math.min(11, rowHeight / 4);
          p.pair(
            "Buy",
            buy,
            column(j) - pad,
            column(j) + pad,
            cy - dy,
            narrow ? 13 : 15,
            muted,
            cream,
            0.48,
          );
          p.pair(
            "Sell",
            sell,
            column(j) - pad,
            column(j) + pad,
            cy + dy,
            narrow ? 13 : 15,
            green,
            green,
            0.48,
          );
        }
      });
    });
    const foot = tableTop + 18 + rowHeight * 6;
    line(foot);
    const tip = rumour(g);
    if (!short) p.small("Courier gossip", mid, foot + 22, 12, gold);
    const news = tip
      ? `${seen(g.day - tip.age)}  ·  ${tip.port} paid well for ${tip.good}.`
      : "No trade tips from the couriers yet.";
    info(news, mid, foot + (short ? 21 : 46), green, short || narrow ? 15 : 18);
  } else {
    info(
      "Market profit   " +
        (g.books.realized < 0 ? "−" : "") +
        money(Math.abs(g.books.realized)),
      mid,
      base - (short ? 33 : 35),
      g.books.realized < 0 ? coral : green,
      size + 1,
    );
    info("Passage", left, tableTop, gold, size, "left");
    ["Income", "Food", "Net / day"].forEach((title, j) =>
      info(title, column(j), tableTop, gold, narrow ? 14 : size),
    );
    const row = tableTop + 17;
    if (!g.books.voyages.length) {
      p.text("No completed flights", mid, row + rowHeight - 12, 23);
      info(
        "Your first route will appear here.",
        mid,
        row + rowHeight - 12 + 29,
      );
    }
    g.books.voyages.forEach((v, i) => {
      const cy = row + (i + 0.5) * rowHeight;
      line(cy - rowHeight / 2);
      const name = v.from + " → " + v.to;
      p.text(
        name,
        left,
        cy - (rowHeight > 40 ? 9 : 0),
        narrow || short ? 16 : 18,
        cream,
        "left",
        "EB Garamond",
        0,
        400,
        item - 6,
      );
      if (rowHeight > 40)
        info(
          (i === 0 ? "Latest trip took " : "") +
            v.days +
            " day" +
            (v.days === 1 ? "" : "s"),
          left,
          cy + 11,
          i === 0 ? green : muted,
          narrow ? 12 : 13,
          "left",
        );
      const net = v.profit - v.food;
      info(signed(v.profit), column(0), cy, cream);
      info(String(v.food), column(1), cy, muted);
      info(
        signed(Math.round((net / v.days) * 10) / 10),
        column(2),
        cy,
        net < 0 ? coral : green,
      );
    });
    const foot = row + rows * rowHeight;
    line(foot);
    info(
      "Income includes jobs, lost cargo and rounds.",
      mid,
      foot + (short ? 19 : 23),
      muted,
      narrow ? 13 : size,
    );
    if (!short)
      info(
        "Daily profit in rupees includes time ashore.",
        mid,
        foot + 46,
        muted,
        narrow ? 13 : size,
      );
  }
}
