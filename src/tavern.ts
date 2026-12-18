import { type Game, date, goods, weight, money } from "./game";
import { terms } from "./freight";
import { rewardSpace } from "./economy";
import { buyRound, roundCost, moraleStep, taverns } from "./crew";
import {
  accept,
  nextStory,
  choose,
  deliver,
  tavernJobs,
  missing,
  milestone,
  deliveryDeadline,
  blocked,
  pickup,
  standing,
  rewardText,
  objective,
  type PastQuest,
  type Quest,
} from "./quests";
import { Paint, cream, gold, ink } from "./paint";
import { contractView, type Offer } from "./contractView";
import type { Cue } from "./audio";

const mint = "#a8e0c6",
  coral = "#ffb88c";
function nextLoad(g: Game, q: Quest) {
  const m = milestone(q);
  if (!m.next) return;
  const next = milestone(q, m.next).objective;
  if (next.kind !== "delivery" || next.good === null) return;
  const { deposit } = terms(g, next, m.objective.to, standing(m).destination);
  return { name: goods[next.good], deposit };
}

function storyTerms(g: Game, active: Quest, when: string) {
  const m = milestone(active);
  const d = m.objective;
  const lines = [objective(d) + (when ? "  ·  " + when : "")];
  const reward = rewardText(m.rewards);
  if ((m.rewards?.length ?? 0) > 1) lines.push("Reward · " + reward);
  else if (reward) lines[0] += "  ·  " + reward;
  if (d.kind === "delivery" && d.good !== null) {
    if (active.dispatch?.deposit)
      lines.push("Deposit back · " + money(active.dispatch.deposit));
    else if (active.pickup) {
      const s = terms(g, d, active.pickup);
      lines.push(
        "Supplied · " +
          s.held * weight[d.good] +
          " kg · " +
          (s.deposit ? "Refundable deposit " + money(s.deposit) : "No deposit"),
      );
    }
  }
  const next = nextLoad(g, active);
  if (next)
    lines.push(
      "Next load · " +
        next.name +
        " · " +
        (next.deposit ? "Deposit " + money(next.deposit) : "No deposit"),
    );
  return lines;
}

type State = {
  offer?: Offer;
  detail?: Quest | PastQuest;
  focus?: number;
  receipt: string;
  page: number;
};
export function tavernState(): State {
  return { receipt: "", page: 0 };
}

export function backFromOffer(state: State) {
  if (!state.offer) return false;
  if (state.offer.stamp) return true;
  if (state.offer.topic) {
    state.offer.topic = undefined;
    state.offer.openedAt = performance.now();
  } else state.offer = undefined;
  return true;
}

export function tavern(
  p: Paint,
  g: Game,
  art: HTMLImageElement,
  wash: HTMLImageElement,
  state: State,
  commit: (cue?: Cue) => void,
  close: () => void,
) {
  if (state.offer) {
    const offer = state.offer;
    return contractView(
      p,
      g,
      art,
      wash,
      offer,
      () => {
        backFromOffer(state);
        commit("tick");
      },
      (topic) => {
        offer.topic = topic;
        commit("tick");
      },
      () => {
        if (
          state.offer !== offer ||
          offer.topic ||
          offer.stamp ||
          !accept(g, offer.job.key)
        )
          return;
        // Persist acceptance now, even if the player closes the tab mid-stamp.
        offer.stamp = { startedAt: performance.now(), elapsed: -1 };
        state.receipt = "Accepted · " + offer.job.title;
        if (offer.job.intro)
          state.detail = g.quests.active.find((q) => q.key === offer.job.key);
        commit();
      },
    );
  }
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
    width - 168,
  );
  const hot = p.hit("Close", right - 38, head - 23, 48, 46, close);
  p.ring(right - 14, head, 17, gold, hot ? "#514134" : ink);
  p.icon("close", right - 14, head, 21);
  p.text(
    money(g.cash),
    right - 46,
    head + (compact ? 0 : 10),
    18,
    cream,
    "right",
    "EB Garamond",
    0,
    400,
    78,
  );
  const ry = y + (compact ? 74 : 102);
  p.line(left, ry - 28, right, ry - 28, "#bc965b77");
  const bottom = y + panel - 12;
  const top = ry + 31;
  const back = () => {
    state.detail = undefined;
    commit("tick");
  };
  const finish = (q: Quest, stageId: string) => {
    const pay = rewardText(milestone(q).rewards);
    if (!deliver(g, q.id, stageId)) return;
    state.receipt = "Delivered  ·  " + pay;
    if (q.intro)
      state.detail = g.quests.history[0]?.id === q.id ? g.quests.history[0] : q;
    commit("sell");
  };

  if (state.detail) {
    const tale = state.detail;
    const ending = "result" in tale;
    const active = ending ? undefined : tale;
    const stage = milestone(tale);
    const step = stage.objective;
    const here = (active?.pickup ?? step.to) === g.port;
    const due = tale.due;
    const latest = rewardText(active?.entries.at(-1)?.rewards);
    const when =
      due === undefined ? "Untimed" : "By " + date({ day: due }, false);
    p.button("‹ Jobs", left, ry - 22, 76, 44, back);
    text(tale.title, left + 88, ry, compact ? 21 : 24, width - 126, gold);
    const status = ending ? "Complete" : latest ? "Paid · " + latest : when;
    info(
      status,
      mid,
      top + 10,
      latest ? mint : cream,
      16,
      width - 32,
      "center",
    );
    const storyTop = top + 26;
    let storyText = tale.intro ?? "";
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
    if (active?.pickup)
      storyText =
        "Collect the goods at the " +
        active.pickup +
        " tavern. The delivery clock is running.";
    const choice = active && step?.kind === "choice" && here;
    const space = bottom - storyTop;
    const optionH = Math.min(65, (space - 65) / 2);
    const details =
      active && !choice
        ? storyTerms(g, active, latest && due !== undefined ? when : "")
        : [];
    const area =
      space -
      (choice ? optionH * 2 + 6 : 68 + Math.max(0, details.length - 1) * 22);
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
        storyTop + area / 2 + (i - (lines.length - 1) / 2) * leading,
        Math.min(size, leading),
        cream,
      ),
    );
    if (ending) {
      if (stage.rewards)
        info(
          "Paid  ·  " + rewardText(stage.rewards),
          mid,
          bottom - 58,
          mint,
          16,
          width - 34,
          "center",
        );
      const next = nextStory(g);
      if (next)
        info(
          next.title + " · " + next.from + " tavern",
          mid,
          bottom - 81,
          gold,
          15,
          width - 34,
          "center",
        );
      p.button("Back to jobs", left, bottom - 43, width - 32, 43, back);
    } else if (choice && step.kind === "choice") {
      step.options.forEach(({ label, next }, i) => {
        const target = milestone(tale, next);
        const ty = bottom - (2 - i) * optionH - (i === 0 ? 6 : 0);
        const reason = blocked(g, target);
        const dest = target.objective;
        const deposit = dest.kind === "delivery" ? terms(g, dest).deposit : 0;
        const hot =
          !reason &&
          p.hit(label, left, ty, width - 32, optionH, () => {
            if (choose(g, active.id, i, stage.id)) commit("open");
          });
        p.frame(
          left,
          ty,
          width - 32,
          optionH,
          reason ? "#dcc9a8" : hot ? "#ffedc5" : "#f5deb1",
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
          reason ||
            objective(dest) +
              (active.legacy
                ? ""
                : " · By " +
                  date({ day: deliveryDeadline(g, target)! }, false)) +
              (deposit ? " · Deposit " + money(deposit) : ""),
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
    } else if (active) {
      const d = stage.objective;
      details.forEach((line, i) =>
        info(
          line,
          mid,
          bottom - 58 - 22 * (details.length - i - 1),
          i ? cream : gold,
          16,
          width - 34,
          "center",
        ),
      );
      let label: string;
      let action: (() => void) | null = null;
      if (active.pickup) {
        const reason = blocked(g, stage);
        if (!here) label = "Visit " + active.pickup + " tavern";
        else if (reason) label = reason;
        else {
          label = "Collect freight";
          action = () => {
            if (pickup(g, active.id)) {
              state.receipt = "Freight collected";
              commit("open");
            }
          };
        }
      } else if (!here || d.kind !== "delivery")
        label = "Visit " + d.to + " tavern";
      else {
        const need = missing(g, active);
        const spaceNeeded = rewardSpace(g, stage);
        if (need && d.good !== null)
          label = "Need " + need + " more " + goods[d.good];
        else if (spaceNeeded) label = "Free " + spaceNeeded + " kg first";
        else {
          label = "Deliver";
          action = () => finish(active, stage.id);
        }
      }
      p.button(label, left, bottom - 43, width - 32, 43, action, true);
    }
    return;
  }
  text("Jobs", left, ry, 24, 62, gold);
  const full = g.morale >= 100;
  const buttonW = full ? 0 : Math.min(148, width * 0.42);
  info(
    state.receipt ||
      (full
        ? "Full morale"
        : "Morale " +
          g.morale +
          "% · +" +
          Math.min(moraleStep, 100 - g.morale)),
    right - buttonW - (full ? 0 : 10),
    ry,
    state.receipt || full ? mint : coral,
    16,
    width - buttonW - 108,
    "right",
  );
  if (!full)
    p.button(
      "Round · " + money(roundCost),
      right - buttonW,
      ry - 22,
      buttonW,
      44,
      g.cash < roundCost
        ? null
        : () => {
            if (buyRound(g)) {
              state.receipt = "";
              commit("buy");
            }
          },
      true,
      "Round",
    );

  const jobs = tavernJobs(g);
  const size = bottom - top >= 268 ? 3 : 2;
  const pages = Math.ceil(jobs.length / size);
  if (state.focus !== undefined) {
    const index = jobs.findIndex(
      (job) => "id" in job && job.id === state.focus,
    );
    if (index >= 0) state.page = Math.floor(index / size);
    state.focus = undefined;
  }
  state.page = Math.min(state.page, pages - 1);
  const page = jobs.slice(state.page * size, (state.page + 1) * size);
  const end = bottom - (pages > 1 ? 49 : 0);
  if (pages > 1) {
    for (const dir of [-1, 1]) {
      const next = state.page + dir;
      p.button(
        dir === 1 ? "›" : "‹",
        dir === 1 ? right - 56 : left,
        bottom - 43,
        56,
        43,
        next < 0 || next >= pages
          ? null
          : () => {
              state.page = next;
              state.receipt = "";
              commit("tick");
            },
      );
    }
    info(
      "Jobs  ·  " + (state.page + 1) + " / " + pages,
      mid,
      bottom - 21,
      gold,
      16,
      width - 160,
      "center",
    );
  }
  const cardH = Math.min(134, (end - top + 8) / Math.max(2, page.length) - 8);
  page.forEach((job, i) => {
    const q = "id" in job ? job : undefined;
    const m = milestone(job),
      d = m.objective;
    const due = q ? q.due : deliveryDeadline(g, m);
    const when =
      due === undefined ? "Untimed" : "By " + date({ day: due }, false);
    const ty = top + i * (cardH + 8),
      cy = ty + cardH / 2;
    const bw = width < 365 ? 82 : 94,
      bx = right - bw - 10;
    const base = left + 12,
      available = bx - base - 10;
    const gap = Math.min(27, cardH * 0.275);
    const inspect = () => {
      if (q) state.detail = q;
      else state.offer = { job, openedAt: performance.now() };
      state.receipt = "";
      commit("tick");
    };
    const id = q ? "Job " + q.id + "/" + m.id : "Offer " + job.key;
    const delivery = q && !q.pickup && d.kind === "delivery";
    const deposit = delivery
      ? (q.dispatch?.deposit ?? 0)
      : d.kind === "delivery"
        ? terms(g, d).deposit
        : 0;
    const need = delivery ? missing(g, q) : 0;
    const space = delivery ? rewardSpace(g, m) : 0;
    const reason = delivery
      ? need
        ? "Missing " + need + " × " + goods[d.good!]
        : space
          ? "Free " + space + " kg first"
          : ""
      : blocked(g, m);
    let label: string, line: string, note: string;
    let action: (() => void) | null;
    if (delivery) {
      label = "Deliver";
      line = "Deliver here  ·  " + when;
      note =
        d.good === null ? "Sealed letter" : d.quantity + " × " + goods[d.good];
      const next = nextLoad(g, q);
      if (next?.deposit) note += " · Next deposit " + money(next.deposit);
      else if (deposit) note += "  ·  Refund " + money(deposit);
      else if (m.rewards?.length && m.rewards.length > 1)
        note +=
          "  ·  " + rewardText(m.rewards.filter((r) => r.kind !== "silver"));
      action = reason ? null : () => finish(q, m.id);
    } else if (q?.pickup) {
      label = "Collect";
      line = objective(d) + "  ·  " + when;
      note = deposit ? "Deposit " + money(deposit) : "Collect your freight";
      action = reason
        ? null
        : () => {
            if (pickup(g, q.id)) {
              state.detail = q;
              state.receipt = "Freight collected";
              commit("open");
            }
          };
    } else if (d.kind === "choice") {
      label = "Choose";
      line = "Your decision";
      note = d.options.map((o) => o.label).join("  /  ");
      action = inspect;
    } else {
      label = "Read";
      line = (d.kind === "arrival" ? objective(d) : d.to) + "  ·  " + when;
      note =
        d.kind === "arrival"
          ? "Meet at " + taverns[d.to]
          : d.good === null
            ? "Sealed letter  ·  0 kg"
            : d.quantity +
              " × " +
              goods[d.good] +
              " · " +
              weight[d.good] * d.quantity +
              " kg" +
              (deposit ? " · Deposit " + money(deposit) : "");
      action = inspect;
    }
    const hot =
      (!q || job.intro) &&
      p.hit("Read " + id, left, ty, bx - left - 3, cardH, inspect);
    p.frame(
      left,
      ty,
      width - 32,
      cardH,
      hot ? "#ffedc5" : reason ? "#e2d4b9" : "#f5deb1",
      "#ae8146",
      7,
    );
    const icon = job.intro
      ? "dragon"
      : d.kind === "delivery" && d.good !== null
        ? goods[d.good]
        : "letter";
    p.icon(icon, base + 10, cy - gap, 21, job.intro ? "#913e28" : "#674222");
    text(
      job.title,
      base + 26,
      cy - gap + 1,
      cardH < 85 ? 18 : 21,
      available - 26,
      "#35251e",
    );
    info(line, base, cy + 1, delivery ? "#106052" : "#69412a", 15, available);
    info(
      reason || note,
      base,
      cy + gap,
      reason ? "#952e21" : "#583922",
      14,
      available,
    );
    const fee = rewardText(m.rewards?.filter((r) => r.kind === "silver"));
    if (fee) p.text(fee, bx + bw / 2, cy - 22, 19, ink);
    p.button(label, bx, cy + (fee ? -10 : -21), bw, 42, action, !!delivery, id);
  });
}
