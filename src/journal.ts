import { letterText } from "./letter";
import { date, ports, goods, money, type Game } from "./game";
import {
  journalLog,
  missing,
  milestone,
  rewardText,
  sharedShortfall,
  objective,
  type Quest,
  type PastQuest,
} from "./quests";
import { Paint, cream, gold, silver } from "./paint";
import { taverns } from "./crew";

const shortDate = (day: number) => date({ day }, false);
const mint = "#a8e0c6",
  coral = "#ffb88c";
type Entry = Quest | PastQuest;

function portPrices(
  p: Paint,
  g: Game,
  left: number,
  right: number,
  top: number,
  bottom: number,
) {
  const width = right - left;
  const narrow = width < 370;
  const nameWidth = narrow ? 80 : 123;
  const column = (width - nameWidth) / ports.length;
  const header = bottom - top < 250 ? 55 : 71;
  const row = (bottom - top - header) / goods.length;
  const center = (i: number) => left + nameWidth + column * (i + 0.5);
  const offset = column * 0.22;
  const rule = "#bc965b55";
  const size = Math.min(narrow ? 14 : 16, Math.floor(row - 1));
  const price = (value: number, x: number, y: number, color: string) =>
    p.text(
      String(value || "–"),
      x,
      y,
      size + 1,
      color,
      "center",
      "Assistant",
      0,
      600,
    );
  const dateY = top + header * 0.46;
  const labelsY = top + header * 0.8;
  p.text("Last seen", left, dateY, size, gold, "left", "Assistant");
  p.text("Rupees / lot", left, labelsY, size, silver, "left", "Assistant");
  ports.forEach((port, j) => {
    const x = center(j);
    const visit = g.books.visits[port];
    const here = port === g.port;
    p.text(port, x, top + header * 0.16, narrow ? 16 : 19, here ? gold : cream);
    p.text(
      visit ? date(visit, false, narrow ? "short" : "long") : "Unvisited",
      x,
      dateY,
      size - 1,
      here ? mint : silver,
      "center",
      "Assistant",
      0,
      600,
      column - 5,
    );
    if (visit) {
      p.text("Buy", x - offset, labelsY, size, cream, "center", "Assistant");
      p.text("Sell", x + offset, labelsY, size, mint, "center", "Assistant");
    }
    p.line(x - column / 2, top + 2, x - column / 2, bottom, rule);
  });
  goods.forEach((name, i) => {
    const y = top + header + i * row;
    const cy = y + row / 2;
    p.line(left, y, right, y, rule);
    if (!narrow) p.icon(name, left + 10, cy, Math.min(20, row - 4));
    p.text(
      name,
      left + (narrow ? 0 : 26),
      cy,
      Math.min(row, narrow ? 16 : 18),
      cream,
      "left",
    );
    ports.forEach((port, j) => {
      const x = center(j);
      const visit = g.books.visits[port];
      if (!visit) {
        p.text("—", x, cy, size, "#8293a1");
        return;
      }
      price(visit.buy[i], x - offset, cy, cream);
      price(visit.sell[i], x + offset, cy, mint);
    });
  });
}

function status(q: Entry) {
  if ("result" in q) return shortDate(q.ended);
  return q.due === undefined ? "Untimed" : "By " + shortDate(q.due);
}
function shipment(g: Game, q: Entry) {
  const d = milestone(q).objective;
  if (d.kind !== "delivery" || "result" in q || q.pickup) return "";
  const gap = missing(g, q);
  if (gap) return gap + " short";
  if (d.good !== null && sharedShortfall(g, d.good)) return "Shared";
  return d.to === g.port ? "Ready" : "Aboard";
}
function progress(q: Entry) {
  return q.pickup && !("result" in q)
    ? "Collect in " + q.pickup
    : objective(milestone(q).objective)
        .replace(" × ", " ")
        .replace(" → ", " to ");
}
function resultLine(q: PastQuest) {
  const d = milestone(q).objective;
  const action =
    q.result === "Completed" && d.kind === "delivery"
      ? "Delivered to " + d.to
      : q.result;
  return action + " on " + shortDate(q.ended);
}

type Row = { label: string; value?: string; pay?: string; color?: string };
export class Journal {
  private tab = 0;
  private page = 0;
  private detail?: Entry;
  private receiptPage = 0;

  draw(
    p: Paint,
    g: Game,
    left: number,
    right: number,
    y: number,
    bottom: number,
    refresh: () => void,
    visit: (job?: Quest) => void,
  ) {
    const width = right - left,
      mid = (left + right) / 2;
    const { active } = g.quests;
    const top = y + 54;
    const height = bottom - top;
    const info = (s: string, py: number, color = cream, size = 16) =>
      p.text(s, mid, py, size, color, "center", "Assistant", 0, 600, width);
    p.tabs(
      ["Quests", "Prices", "Log"],
      this.tab,
      left,
      y,
      width,
      (i) => {
        this.tab = i;
        this.page = 0;
        this.detail = undefined;
        refresh();
      },
      active.length,
    );

    const q = this.detail;
    if (q) {
      const past = "result" in q;
      const m = milestone(q);
      const step = m.objective;
      const lines: Row[] = [];
      for (const e of q.entries) {
        const rewards = e.rewards ?? [];
        const inline = rewards.length === 1 && rewards[0].kind === "silver";
        lines.push({
          label: shortDate(e.day),
          value: e.text,
          pay: inline ? "+" + rewardText(rewards) : undefined,
        });
        if (!inline)
          for (const reward of rewards)
            lines.push({
              label: "Paid",
              value: rewardText([reward]),
              color: mint,
            });
        if (e.refund)
          lines.push({
            label: e.refund < 0 ? "Deposit lost" : "Deposit returned",
            value: money(Math.abs(e.refund)),
            color: e.refund < 0 ? coral : mint,
          });
        if (e.standing)
          lines.push({
            label: "Reputation",
            value: e.standing.replace(/\s*·\s*/g, ", "),
            color: gold,
          });
      }
      if (past) {
        if (
          q.result === "Completed" &&
          step.kind === "delivery" &&
          step.outcome
        ) {
          for (const label of step.outcome.split(/(?<=\.) /))
            lines.push({ label });
        } else if (q.intelligence) {
          for (const label of letterText(q.intelligence))
            lines.push({ label, color: gold });
        } else if (q.result !== "Completed" && q.due !== undefined)
          lines.push({
            label: "Deadline missed",
            value: shortDate(q.due),
            color: coral,
          });
      } else {
        const state = shipment(g, q);
        if (state)
          lines.push({
            label: "Cargo",
            value: state,
            color: state.endsWith("short") ? coral : mint,
          });
        if (q.pickup)
          lines.push({ label: "Collect at", value: taverns[q.pickup] });
        else if (step.kind !== "arrival")
          lines.push({
            label: "Visit",
            value: taverns[step.to] + ", " + step.to,
          });
        if (q.dispatch?.deposit)
          lines.push({
            label: "Refundable deposit",
            value: money(q.dispatch.deposit),
          });
        if (q.dispatch?.good === null)
          lines.push({ label: "Sealed letter", value: "Inspect in Inventory" });
        if (!q.pickup && step.kind === "delivery" && step.good !== null) {
          const gap = sharedShortfall(g, step.good);
          if (gap > missing(g, q))
            lines.push({
              label: "All orders need " + gap + " more " + goods[step.good],
              color: coral,
            });
        }
        for (const reward of m.rewards ?? [])
          lines.push({
            label: "Next reward",
            value: rewardText([reward]),
            color: mint,
          });
      }
      const maxRows = Math.max(1, Math.floor((height - 102) / 23));
      const pages = Math.max(1, Math.ceil(lines.length / maxRows));
      this.receiptPage = Math.min(this.receiptPage, pages - 1);
      const page = this.receiptPage;
      if (pages > 1)
        for (const dir of [-1, 1]) {
          const next = page + dir;
          p.button(
            dir < 0 ? "‹" : "›",
            dir < 0 ? left : right - 42,
            top - 6,
            42,
            42,
            next < 0 || next >= pages
              ? null
              : () => {
                  this.receiptPage = next;
                  refresh();
                },
          );
        }
      p.text(
        q.title,
        mid,
        top + 12,
        height < 260 ? 20 : 25,
        cream,
        "center",
        "EB Garamond",
        0,
        400,
        width - (pages > 1 ? 96 : 0),
      );
      const start = top + 54;
      if (past)
        info(
          resultLine(q),
          top + 39,
          q.result === "Completed" ? mint : coral,
          16,
        );
      else
        p.pair(
          progress(q),
          status(q),
          left,
          right,
          top + 39,
          16,
          cream,
          gold,
          0.64,
        );
      const shown = lines.slice(page * maxRows, (page + 1) * maxRows);
      const dy = Math.min(
        49,
        (bottom - 48 - start) / Math.max(1, shown.length),
      );
      shown.forEach(({ label, value, pay, color }, i) => {
        const y = start + (i + 0.5) * dy;
        if (value === undefined) info(label, y, color ?? cream, 16);
        else if (/^[0-9]/.test(label)) {
          p.text(label, left, y, 15, silver, "left", "Assistant", 0, 600, 63);
          p.text(
            value,
            left + 70,
            y,
            16,
            cream,
            "left",
            "Assistant",
            0,
            600,
            width - (pay ? 136 : 70),
          );
          if (pay)
            p.text(pay, right, y, 16, mint, "right", "Assistant", 0, 700, 59);
        } else
          p.pair(
            label,
            value,
            left,
            right,
            y,
            16,
            silver,
            color ?? cream,
            label.length < 8 ? 0.27 : 0.54,
          );
        if (i < shown.length - 1 && dy > 36)
          p.line(left, y + dy / 2, right, y + dy / 2, "#bc965b55");
      });
      const here = !past && (q.pickup ?? step.to) === g.port;
      p.button(
        "Back",
        left,
        bottom - 44,
        here ? width * 0.36 : width,
        44,
        () => {
          this.detail = undefined;
          refresh();
        },
      );
      if (here)
        p.button(
          "Visit tavern",
          left + width * 0.36 + 8,
          bottom - 44,
          width * 0.64 - 8,
          44,
          () => visit(q),
          true,
        );
      return;
    }

    if (this.tab === 1) {
      portPrices(p, g, left, right, top, bottom);
      return;
    }

    const log = this.tab === 2;
    const list: (Entry | string)[] = log
      ? journalLog(g)
      : [...active].sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity));
    if (log) {
      p.pair(date(g), money(g.cash), left, right, top + 9, 17, cream, gold);
      info(
        "Reputation   " +
          ports
            .map((port) => port + " " + g.quests.reputation[port])
            .join("   "),
        top + 31,
        gold,
        15,
      );
      p.line(left, top + 44, right, top + 44, "#bc965b55");
      if (!list.length) {
        const tips = [
          "Our first voyage",
          "Buy indigo in Bombay.",
          "Sell it in Goa for a profit.",
          "Bring pepper home to Bombay.",
          "Pack one lot of each food per day.",
        ];
        tips.forEach((s, i) =>
          p.text(
            s,
            mid,
            top + 48 + ((i + 0.5) * (height - 48)) / tips.length,
            19,
            i ? cream : gold,
            "center",
            "EB Garamond",
            0,
            400,
            width,
          ),
        );
        return;
      }
    } else if (!list.length) {
      p.icon("letter", mid, top + height * 0.14, 31);
      p.text("No quests in progress", mid, top + height * 0.32, 23);
      info("Visit the tavern to find work.", top + height * 0.32 + 27, silver);
      p.button(
        "Visit tavern",
        left,
        bottom - 44,
        width,
        44,
        () => visit(),
        true,
      );
      return;
    }

    const start = log ? top + 48 : top;
    const available = bottom - start;
    const minRow = log ? 46 : 72;
    const footer = log && list.length * minRow <= available ? 0 : 48;
    const size = Math.max(1, Math.floor((available - footer) / minRow));
    const pages = Math.ceil(list.length / size);
    this.page = Math.min(this.page, pages - 1);
    const slot = Math.min(log ? 64 : 100, (available - footer) / size);
    list.slice(this.page * size, (this.page + 1) * size).forEach((item, i) => {
      const ty = start + i * slot,
        cy = ty + (slot - 6) / 2;
      if (typeof item === "string") {
        p.text(
          item.replace(/\s*·\s*/g, ", "),
          left + 8,
          cy,
          18,
          silver,
          "left",
          "EB Garamond",
          0,
          400,
          width - 16,
        );
        if (i > 0) p.line(left, ty - 3, right, ty - 3, "#bc965b44");
        return;
      }
      const hot = p.hit("Quest " + item.id, left, ty, width, slot - 6, () => {
        this.detail = item;
        this.receiptPage = 0;
        refresh();
      });
      p.frame(
        left,
        ty,
        width,
        slot - 6,
        hot ? "#354256" : "#101c2c",
        "#936e40",
        6,
      );
      const past = "result" in item;
      const hint = past
        ? item.result !== "Completed"
          ? coral
          : mint
        : item.due === g.day
          ? coral
          : gold;
      const rewards = past
        ? item.entries.flatMap((e) => e.rewards ?? [])
        : milestone(item).rewards;
      const amount = rewardText(rewards?.filter((r) => r.kind === "silver"));
      const x = left + 11,
        end = right - (past ? 30 : 11);
      if (past) p.text("›", right - 14, cy, 24, gold);
      p.text(
        item.title,
        x,
        cy - (past ? 9 : 14),
        past ? 18 : 21,
        cream,
        "left",
        "EB Garamond",
        0,
        400,
        width - (past ? (amount ? 111 : 44) : 126),
      );
      if (!past)
        p.text(
          status(item),
          end,
          cy - 14,
          16,
          hint,
          "right",
          "Assistant",
          0,
          600,
          100,
        );
      if (amount) p.text(amount, end, cy + (past ? -9 : 13), 18, gold, "right");
      const state = shipment(g, item);
      if (state)
        p.badge(
          state,
          end - 104,
          cy + 13,
          76,
          state.endsWith("short") ? coral : mint,
        );
      p.text(
        past ? resultLine(item) : progress(item),
        x,
        cy + (past ? 10 : 13),
        width < 295 ? 14 : 16,
        past ? hint : silver,
        "left",
        "Assistant",
        0,
        600,
        width - (past ? 44 : state ? 170 : 99),
      );
    });
    if (pages > 1) {
      for (const dir of [-1, 1]) {
        const next = this.page + dir;
        const x = dir === 1 ? right - 48 : left;
        p.button(
          dir === 1 ? "›" : "‹",
          x,
          bottom - 44,
          48,
          44,
          next < 0 || next >= pages
            ? null
            : () => {
                this.page = next;
                refresh();
              },
        );
      }
      info(this.page + 1 + " / " + pages, bottom - 22, gold);
    } else if (!log)
      p.pair(
        shortDate(g.day),
        "Tap a quest for details",
        left + 8,
        right - 8,
        bottom - 22,
        15,
        gold,
        silver,
        0.34,
      );
  }
}
