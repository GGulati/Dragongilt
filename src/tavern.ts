import { type Game, date, goods, weight, money } from "./game";
import { rewardSpace } from "./economy";
import { buyRound, roundCost, moraleStep, taverns } from "./crew";
import {
  accept,
  activeStory,
  nextStory,
  choose,
  deliver,
  deliveries,
  offers,
  missing,
  milestone,
  dueOn,
  rewardText,
  objective,
  type Definition,
  type PastQuest,
} from "./quests";
import { Paint, cream, gold, ink } from "./paint";
import type { Cue } from "./audio";

const mint = "#a8e0c6",
  coral = "#ffb88c";
export function handIns(g: Game) {
  return deliveries(g).filter((q) => !q.intro && q.step.to === g.port);
}
export function storyHere(g: Game) {
  const q = activeStory(g);
  return q
    ? milestone(q).objective.to === g.port
    : nextStory(g)?.from === g.port;
}
export function tavernState(g: Game) {
  const active = activeStory(g);
  return {
    tab: handIns(g).length
      ? 1
      : active && milestone(active).objective.to === g.port
        ? 2
        : 0,
    ending: undefined as PastQuest | undefined,
    receipt: "",
  };
}
type State = ReturnType<typeof tavernState>;
export function tavern(
  p: Paint,
  g: Game,
  art: HTMLImageElement,
  state: State,
  commit: (cue: Cue) => void,
  close: () => void,
) {
  const { c, w, h } = p;
  const split = w >= 580 && w > h * 1.15;
  const width = split
    ? Math.max(330, Math.min(500, w * 0.52))
    : Math.min(540, w);
  const side = split ? w - width : 0;
  const x = split ? side : (w - width) / 2;
  const compact = h < 490;
  const panel = compact ? Math.min(321, h - 12) : Math.min(430, h * 0.75);
  const y = split ? (h - panel) / 2 : h - panel;
  const left = x + 16,
    right = x + width - 16,
    mid = x + width / 2;
  const picW = split ? side : w,
    picH = split ? h : Math.max(y + 55, 165);
  c.fillStyle = "#100f17";
  c.fillRect(0, 0, w, h);
  if (art.naturalWidth) {
    const scale = Math.max(picW / art.naturalWidth, picH / art.naturalHeight);
    const pw = art.naturalWidth * scale,
      ph = art.naturalHeight * scale;
    c.drawImage(art, (picW - pw) / 2, Math.min(0, (picH - ph) * 0.13), pw, ph);
  }
  const fade = c.createLinearGradient(0, 0, 0, picH);
  fade.addColorStop(0, "#070d17aa");
  fade.addColorStop(0.27, "#090e1800");
  fade.addColorStop(0.65, "#100b1900");
  fade.addColorStop(1, "#100f17");
  c.fillStyle = fade;
  c.fillRect(0, 0, picW, picH);
  if (split) {
    c.fillStyle = ink;
    c.fillRect(x, 0, width, h);
    p.line(x, 0, x, h, gold);
  } else p.frame(x, y, width, panel + 8, ink, gold, 9);
  const info = (
    s: string,
    px: number,
    py: number,
    color = cream,
    size = 15,
    max = width - 32,
    align: CanvasTextAlign = "left",
  ) => p.text(s, px, py, size, color, align, "Assistant", 0, 600, max);
  const text = (
    s: string,
    px: number,
    py: number,
    size: number,
    max: number,
    color = cream,
  ) => p.text(s, px, py, size, color, "left", "EB Garamond", 0, 400, max);
  const head = y + (compact ? 25 : 37);
  if (!compact)
    p.small(g.port + "  ·  " + date(g, false), left, y + 19, 12, gold, "left");
  text(
    taverns[g.port],
    left,
    head + (compact ? 0 : 10),
    compact ? 24 : 29,
    width - 95,
  );
  const hot = p.hit("Close", right - 38, head - 23, 48, 46, close);
  p.ring(right - 14, head, 17, gold, hot ? "#514134" : ink);
  p.icon("close", right - 14, head, 21);
  const ry = y + (compact ? 76 : 105);
  p.line(left, ry - 30, right, ry - 30, "#bc965b77");
  const buttonW = Math.min(185, width * 0.46);
  const story = state.tab === 2;
  const active = activeStory(g);
  const tale = state.ending ?? active ?? nextStory(g);
  const orders = handIns(g);
  const stage = tale && milestone(tale);
  const here = stage?.objective.to === g.port;
  const due = active ? active.due : stage && dueOn(stage, g.day);
  const latest = rewardText(active?.entries.at(-1)?.rewards);
  const when =
    due === undefined ? "Untimed" : "By " + date({ day: due }, false);
  if (story) {
    text(
      tale?.title ?? "Vara’s charts",
      left,
      ry - 1,
      compact ? 22 : 26,
      width - 150,
      gold,
    );
    info(
      state.ending
        ? "Complete"
        : !tale
          ? "History"
          : latest
            ? "Paid · " + latest
            : when,
      right,
      ry,
      cream,
      15,
      110,
      "right",
    );
  } else {
    info(
      g.morale < 100
        ? "Morale " +
            g.morale +
            "%  ·  +" +
            Math.min(moraleStep, 100 - g.morale)
        : "Crew morale  100%",
      left,
      ry - 10,
      g.morale < 100 ? coral : mint,
      16,
      width - buttonW - 40,
    );
    info(money(g.cash), left, ry + 11, cream, 16, width - buttonW - 40);
    const full = g.morale >= 100;
    p.button(
      full ? "Full morale" : "Round · " + money(roundCost),
      right - buttonW,
      ry - 22,
      buttonW,
      44,
      full || g.cash < roundCost
        ? null
        : () => {
            if (buyRound(g)) commit("buy");
          },
      !full,
      "Round",
    );
  }
  const tabsY = ry + 23;
  p.tabs(
    [
      "Jobs",
      "Hand in" + (orders.length ? " · " + orders.length : ""),
      "Story" + (storyHere(g) && !story ? " ◆" : ""),
    ],
    state.tab,
    left,
    tabsY,
    width - 32,
    (tab) => {
      state.tab = tab;
      state.receipt = "";
      state.ending = undefined;
      commit("tick");
    },
  );
  const top = tabsY + 9 + 42;
  const bottom = y + panel - 12;
  if (story) {
    const step = stage?.objective;
    const ending = state.ending;

    let storyText =
      tale?.intro ??
      (g.quests.flags.reef === "lit"
        ? "Vara’s pupils keep watch over the reef. Three green flashes guide the pilots home."
        : "The pilots know Vara’s name now. Her story is in your Journal.");
    if (ending && step?.kind === "delivery")
      storyText = step.outcome ?? storyText;
    else if (active && step) {
      if (step.kind === "choice")
        storyText = here
          ? step.prompt
          : "Return to " +
            taverns[step.to] +
            " in " +
            step.to +
            " to make your choice.";
      else storyText = step.description ?? storyText;
    }
    const choice = active && step?.kind === "choice" && here;
    const space = bottom - top;
    const optionH = Math.min(65, (space - 65) / 2);
    const splitReward = !ending && (stage?.rewards?.length ?? 0) > 1;
    const area = space - (choice ? optionH * 2 + 6 : splitReward ? 92 : 68);
    const size = area < 85 ? 16 : 19;
    const lines: string[] = [];
    p.c.font = size + 'px "EB Garamond"';
    for (const word of (storyText ?? "").split(" ")) {
      const last = lines.at(-1);
      if (!last || p.c.measureText(last + " " + word).width > width - 44)
        lines.push(word);
      else lines[lines.length - 1] += " " + word;
    }
    const leading = Math.min(size + 4, area / lines.length);
    lines.forEach((line, i) =>
      p.text(
        line,
        mid,
        top + area / 2 + (i - (lines.length - 1) / 2) * leading,
        Math.min(size, leading),
        cream,
      ),
    );
    if (ending || !tale || !stage) {
      if (ending && stage?.rewards)
        info(
          "Paid  ·  " + rewardText(stage.rewards),
          mid,
          bottom - 58,
          mint,
          16,
          width - 34,
          "center",
        );
      p.button(
        ending && nextStory(g) ? "Next story" : "Back to jobs",
        left,
        bottom - 43,
        width - 32,
        43,
        () => {
          if (!ending || !nextStory(g)) state.tab = 0;
          state.ending = undefined;
          commit("tick");
        },
      );
    } else if (choice && step.kind === "choice") {
      step.options.forEach(({ label, next }, i) => {
        const target = milestone(tale, next);
        const ty = bottom - (2 - i) * optionH - (i === 0 ? 6 : 0);
        const hot = p.hit(label, left, ty, width - 32, optionH, () => {
          if (choose(g, active.id, i, stage.id)) commit("open");
        });
        p.frame(
          left,
          ty,
          width - 32,
          optionH,
          hot ? "#ffedc5" : "#f5deb1",
          "#ae8146",
        );
        text(
          label,
          left + 12,
          ty + optionH * 0.32,
          Math.min(21, optionH * 0.4),
          width - 134,
          ink,
        );
        info(
          objective(target.objective),
          left + 12,
          ty + optionH * 0.73,
          "#69412a",
          14,
          width - 134,
        );
        if (target.rewards)
          p.text(
            rewardText(target.rewards),
            right - 60,
            ty + optionH / 2,
            18,
            ink,
            "center",
            "EB Garamond",
            0,
            400,
            60,
          );
        p.icon("arrow", right - 17, ty + optionH / 2, 17, ink);
      });
    } else {
      const d = stage.objective;
      const spaceNeeded = rewardSpace(g, stage);
      const need = d.kind === "delivery" ? missing(g, d) : 0;
      const ready =
        active && here && d.kind === "delivery" && !need && !spaceNeeded;
      const canStart = !active && tale.from === g.port;
      const payment = rewardText(stage.rewards);
      const hint =
        !active && !canStart
          ? "Start at " + taverns[tale.from] + " in " + tale.from
          : [
              objective(d),
              latest && due !== undefined ? when : "",
              splitReward ? "" : payment,
            ]
              .filter(Boolean)
              .join("  ·  ");
      info(
        hint,
        mid,
        bottom - (splitReward ? 82 : 58),
        gold,
        16,
        width - 34,
        "center",
      );
      if (splitReward)
        info(
          "Reward  ·  " + payment,
          mid,
          bottom - 58,
          cream,
          16,
          width - 34,
          "center",
        );
      const label = !active
        ? canStart
          ? "Begin story"
          : "Visit " + tale.from
        : !here
          ? "Visit " + d.to + " tavern"
          : need && d.kind === "delivery" && d.good !== null
            ? "Need " + need + " more " + goods[d.good]
            : spaceNeeded
              ? "Free " + spaceNeeded + " kg first"
              : "Deliver";
      p.button(
        label,
        left,
        bottom - 43,
        width - 32,
        43,
        canStart
          ? () => {
              if (accept(g, tale.key)) commit("open");
            }
          : ready
            ? () => {
                if (deliver(g, active.id, stage.id)) {
                  if (g.quests.history[0]?.id === active.id)
                    state.ending = g.quests.history[0];
                  commit("sell");
                }
              }
            : null,
        true,
      );
    }
    return;
  }
  if (state.tab === 1 && !orders.length) {
    p.text(
      state.receipt || "Nothing to hand in here",
      mid,
      top + (bottom - top) * 0.36,
      22,
      state.receipt ? mint : cream,
    );
    info(
      active && here
        ? active.title + " awaits you here."
        : "Check your Journal for the next stop.",
      mid,
      top + (bottom - top) * 0.36 + 28,
      gold,
      15,
      width - 32,
      "center",
    );
    p.button(
      active && here ? "Continue story" : "Browse jobs",
      left,
      bottom - 45,
      width - 32,
      44,
      () => {
        state.tab = active && here ? 2 : 0;
        commit("tick");
      },
    );
    return;
  }
  const cardH = (bottom - top - 7) / 2;
  const list: Definition[] =
    state.tab === 1
      ? orders
      : offers(g).map(
          (offer) => g.quests.active.find((q) => q.key === offer.key) ?? offer,
        );
  if (state.tab === 1 && orders.length === 1) {
    const d = orders[0].step;
    const need = missing(g, d);
    const note =
      need && d.good !== null
        ? "Bring " + need + " more " + goods[d.good] + " from the Market."
        : active && here
          ? active.title + " also awaits you here."
          : "Payment goes straight to your purse.";
    info(note, mid, bottom - cardH / 2, gold, 15, width - 32, "center");
  }
  list.forEach((item, i) => {
    const m = milestone(item);
    const d = m.objective;
    if (d.kind !== "delivery") return;
    const order = state.tab === 1 ? orders[i] : undefined;
    const taken = g.quests.active.some((q) => q.key === item.key);
    const ty = top + i * (cardH + 7),
      cy = ty + cardH / 2;
    const edge = right - 10,
      bw = compact ? 83 : 92,
      base = left + 11;
    const gap = Math.min(25, cardH * 0.27);
    p.frame(
      left,
      ty,
      width - 32,
      cardH,
      taken && !order ? "#e2d4b9" : "#f5deb1",
      "#ae8146",
      6,
    );
    text(
      item.title,
      base,
      cy - gap,
      compact ? 18 : 21,
      width - 58 - bw,
      "#35251e",
    );
    info(
      d.to + "  ·  By " + date({ day: dueOn(m, g.day)! }, false),
      base,
      cy,
      "#69412a",
      15,
      width - 58 - bw,
    );
    p.icon(
      d.good === null ? "letter" : goods[d.good],
      base + 8,
      cy + gap,
      17,
      "#543421",
    );
    const need = missing(g, d);
    const amount =
      d.good === null
        ? "Sealed letter  ·  0 kg"
        : d.quantity +
          " × " +
          goods[d.good] +
          "  ·  " +
          (order && need
            ? need + " short"
            : weight[d.good] * d.quantity + " kg");
    info(
      amount,
      base + 21,
      cy + gap,
      order && need ? "#922e1b" : "#42271e",
      14,
      width - 80 - bw,
    );
    p.text(rewardText(m.rewards), edge - bw / 2, cy - 23, 19, ink);
    p.button(
      order ? "Deliver" : taken ? "Taken" : "Accept",
      edge - bw,
      cy - 10,
      bw,
      42,
      order
        ? need
          ? null
          : () => {
              if (deliver(g, order.id, m.id)) {
                state.receipt = "Delivered  ·  " + rewardText(m.rewards);
                commit("sell");
              }
            }
        : taken
          ? null
          : () => {
              if (accept(g, item.key)) commit("open");
            },
      false,
      "Job " + item.key,
    );
  });
}
