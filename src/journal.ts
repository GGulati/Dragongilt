import { date, ports, goods, money, type Game } from "./game";
import {
  missing,
  milestone,
  rewardText,
  sharedShortfall,
  nextStory,
  objective,
  type Quest,
  type PastQuest,
} from "./quests";
import { Paint, cream, gold, ink, silver } from "./paint";
import { taverns } from "./crew";

const shortDate = (day: number) => date({ day }, false);
const mint = "#a8e0c6",
  coral = "#ffb88c";
type Entry = Quest | PastQuest;

function status(q: Entry) {
  if ("result" in q) return q.result + " · " + shortDate(q.ended);
  return q.due === undefined ? "No deadline" : "By " + shortDate(q.due);
}
function progress(g: Game, q: Entry) {
  const d = milestone(q).objective;
  if (d.kind !== "delivery") return objective(d);
  const label = objective(d);
  if (q.pickup && !("result" in q)) return "Collect freight in " + q.pickup;
  if ("result" in q) return label;
  const short = missing(g, q);
  if (short) return label + " · " + short + " short";
  if (d.good !== null && sharedShortfall(g, d.good)) return label + " · Shared";
  return label + (d.to === g.port ? " · Ready" : " · Aboard");
}

export class Journal {
  private tab = 0;
  private page = 0;
  private detail?: Entry;

  draw(
    p: Paint,
    g: Game,
    left: number,
    right: number,
    y: number,
    bottom: number,
    refresh: () => void,
    visit: (story: boolean) => void,
  ) {
    const width = right - left,
      mid = (left + right) / 2;
    const { active, history } = g.quests;
    const top = y + 54;
    const height = bottom - top;
    const info = (s: string, py: number, color = cream, size = 16) =>
      p.text(s, mid, py, size, color, "center", "Assistant", 0, 600, width);
    p.tabs(
      ["Active · " + active.length, "History", "Log"],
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
    );

    const q = this.detail;
    if (q) {
      const past = "result" in q;
      const m = milestone(q);
      const step = m.objective;
      const lines = q.entries.flatMap((e) => {
        const rewards = rewardText(e.rewards);
        const line = shortDate(e.day) + "  ·  " + e.text;
        const receipt =
          (e.rewards?.length ?? 0) > 1
            ? [line, "Paid · " + rewards]
            : [line + (rewards ? "   + " + rewards : "")];
        if (e.refund)
          receipt.push(
            (e.refund < 0 ? "Deposit lost · " : "Deposit returned · ") +
              money(Math.abs(e.refund)),
          );
        if (e.standing) receipt.push("Trust · " + e.standing);
        return receipt;
      });
      if (past && q.result === "Completed") {
        if (step.kind === "delivery" && step.outcome)
          lines.push(...step.outcome.split(/(?<=\.) /));
      } else if (past) {
        if (q.intelligence) lines.push(...q.intelligence);
        else if (q.due !== undefined)
          lines.push("Deadline missed · " + shortDate(q.due));
      } else {
        if (q.pickup) lines.push("Collect at " + taverns[q.pickup]);
        else if (step.kind !== "arrival")
          lines.push("Visit " + taverns[step.to] + " in " + step.to);
        if (q.dispatch?.deposit)
          lines.push("Refundable deposit · " + money(q.dispatch.deposit));
        if (q.dispatch?.good === null)
          lines.push("Sealed letter · Inspect in Cargo");
        if (!q.pickup && step.kind === "delivery" && step.good !== null) {
          const gap = sharedShortfall(g, step.good);
          if (gap > missing(g, q))
            lines.push("All orders need " + gap + " more " + goods[step.good]);
        }
        if (m.rewards?.length)
          lines.push("Next reward · " + rewardText(m.rewards));
      }
      const compact = height < 260;
      p.text(
        q.title,
        mid,
        top + 12,
        compact ? 20 : 25,
        cream,
        "center",
        "EB Garamond",
        0,
        400,
        width,
      );
      info(status(q) + "  ·  " + progress(g, q), top + 39, gold, 15);
      const start = top + 54,
        dy = Math.min(38, (bottom - 50 - start) / lines.length);
      lines.forEach((line, i) =>
        info(line, start + (i + 0.5) * dy, silver, Math.min(16, dy)),
      );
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
          () => visit(!!q.intro),
          true,
        );
      return;
    }

    if (this.tab === 2) {
      const lines = g.log.length
        ? g.log
        : [
            "Our first voyage",
            "Buy indigo in Bombay.",
            "Sell it in Goa for a profit.",
            "Bring pepper home to Bombay.",
            "Pack one lot of each food per day.",
          ];
      p.small(date(g), mid, top + 10);
      info(
        "Trust · " +
          ports.map((port) => port + " " + g.quests.trust[port]).join("  ·  "),
        top + 33,
        gold,
        15,
      );
      lines.forEach((s, i) =>
        p.text(
          s,
          mid,
          top + 49 + ((i + 0.5) * (height - 80)) / 5,
          19,
          cream,
          "center",
          "EB Garamond",
          0,
          400,
          width,
        ),
      );
      const reputation = g.quests.reputation;
      info(
        money(g.cash, true) +
          (reputation ? "  ·  Reputation " + reputation : ""),
        bottom - 14,
        gold,
      );
      return;
    }

    const list: Entry[] =
      this.tab === 1
        ? history
        : [...active].sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity));
    if (!list.length) {
      const tale = nextStory(g);
      p.icon(this.tab ? "journal" : "letter", mid, top + height * 0.14, 31);
      p.text(
        this.tab ? "No history yet" : "No active quests",
        mid,
        top + height * 0.32,
        23,
      );
      info(
        this.tab
          ? "Completed and expired quests appear here."
          : "Find letters and orders at the tavern.",
        top + height * 0.32 + 27,
        silver,
      );
      if (!this.tab) {
        if (tale)
          info(
            tale.title + "  ·  " + tale.from + " tavern",
            bottom - 64,
            gold,
            15,
          );
        p.button(
          "Visit tavern",
          left,
          bottom - 44,
          width,
          44,
          () => visit(false),
          true,
        );
      }
      return;
    }
    const size = Math.max(1, Math.floor((height - 48) / 72));
    const pages = Math.ceil(list.length / size);
    this.page = Math.min(this.page, pages - 1);
    const slot = Math.min(100, (height - 48) / size);
    list.slice(this.page * size, (this.page + 1) * size).forEach((item, i) => {
      const ty = top + i * slot,
        cy = ty + (slot - 6) / 2;
      const hot = p.hit("Quest " + item.id, left, ty, width, slot - 6, () => {
        this.detail = item;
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
      const m = milestone(item);
      const past = "result" in item;
      const hint = past
        ? item.result !== "Completed"
          ? coral
          : mint
        : item.due === g.day
          ? coral
          : gold;
      p.text(
        item.title,
        left + 11,
        cy - 14,
        20,
        cream,
        "left",
        "EB Garamond",
        0,
        400,
        width - 133,
      );
      p.text(
        status(item),
        right - 10,
        cy - 14,
        14,
        hint,
        "right",
        "Assistant",
        0,
        600,
        105,
      );
      p.text(
        progress(g, item),
        left + 11,
        cy + 12,
        15,
        silver,
        "left",
        "Assistant",
        0,
        600,
        width - 99,
      );
      const rewards = past
        ? item.entries.flatMap((e) => e.rewards ?? [])
        : m.rewards;
      const amount = rewardText(rewards?.filter((r) => r.kind === "silver"));
      if (amount) p.text(amount, right - 10, cy + 12, 17, gold, "right");
      else p.icon("arrow", right - 22, cy + 12, 16);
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
    } else
      info(
        shortDate(g.day) + "   ·   Tap a quest for details",
        bottom - 22,
        gold,
        15,
      );
  }
}
