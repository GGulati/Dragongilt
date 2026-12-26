import type { AtlasArt } from "./chart";
import { keeperTalk, hostLabel, type Topic } from "./conversation";
import { fieldNews } from "./region";
import { type Game, date, goods, weight, money } from "./game";
import { terms } from "./freight";
import { rewardSpace, tavernRumour } from "./economy";
import { buyRound, roundCost, moraleStep, taverns } from "./crew";
import {
  accept,
  nextStory,
  choose,
  deliver,
  tavernJobs,
  questStop,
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
  const lines: [string, string][] = [[objective(d), rewardText(m.rewards)]];
  if (when) lines.push(["Deadline", when]);
  if (d.kind === "delivery" && d.good !== null) {
    if (active.dispatch?.deposit)
      lines.push(["Deposit back", money(active.dispatch.deposit)]);
    else if (active.pickup) {
      const s = terms(g, d, active.pickup);
      lines.push([
        s.held * weight[d.good] + " kg supplied",
        s.deposit ? "Deposit " + money(s.deposit) : "No deposit",
      ]);
    }
  }
  const next = nextLoad(g, active);
  if (next)
    lines.push([
      "Next load of " + next.name,
      next.deposit ? "Deposit " + money(next.deposit) : "No deposit",
    ]);
  return lines;
}

type State = {
  offer?: Offer;
  topic?: Topic;
  detail?: Quest | PastQuest;
  focus?: number;
  tab: number;
  boughtRound?: boolean;
  receipt?: { message: string; fee: string; until: number };
  page: number;
};
export function tavernState(): State {
  return { page: 0, tab: 0 };
}

const localVoices = {
  Grain: [
    "A miller",
    "Grain is coming to market.",
    "The mills are buying grain.",
  ],
  Cotton: [
    "A spinner",
    "The cotton bales are coming in.",
    "The looms need more cotton.",
  ],
  Cloth: [
    "A weaver",
    "We’ve more cloth to sell.",
    "Buyers are taking our cloth.",
  ],
  Iron: ["A smith", "An iron delivery is due.", "The smiths need more iron."],
  Indigo: [
    "A dyer",
    "Fresh indigo is on the way.",
    "Every dyer I know wants indigo.",
  ],
  Pepper: [
    "A spice broker",
    "More pepper sacks are due in.",
    "I’ve orders for pepper piling up.",
  ],
  Cinnamon: [
    "A spice merchant",
    "More cinnamon is coming in.",
    "My buyers are after cinnamon.",
  ],
  Chrysalisk: [
    "A glassworker",
    "We’re expecting fresh chrysalisk.",
    "The glassworks need chrysalisk.",
  ],
  Goats: [
    "A goatherd",
    "I’ve another herd of goats coming.",
    "The roost wants more goats.",
  ],
};

function localNews(
  p: Paint,
  g: Game,
  left: number,
  right: number,
  top: number,
  bottom: number,
) {
  const tip = tavernRumour(g);
  const [speaker, supply, demand] = tip
    ? localVoices[tip.good]
    : ["The tavern keeper", "", "It’s a quiet day at the market."];
  const city = g.region.cities[g.port];
  const outgoing = [...g.region.ships]
    .reverse()
    .find((v) => v.from === g.port && v.due > g.day);
  const boat = g.region.ships
    .filter((v) => v.to === g.port)
    .sort((a, b) => a.due - b.due)[0];
  const showOutbound = outgoing && (!boat || boat.due > g.day + 1);
  const source =
    city.arrival || boat || outgoing ? "The harbourmaster" : speaker;
  const line =
    city.arrival ||
    (showOutbound
      ? outgoing.n +
        " × " +
        goods[outgoing.good] +
        " headed for " +
        outgoing.to +
        ". Due " +
        date({ day: outgoing.due }, false) +
        "."
      : boat
        ? goods[boat.good] +
          " " +
          boat.mode +
          " from " +
          boat.from +
          (boat.due <= g.day
            ? " is overdue."
            : " due " + date({ day: boat.due }, false) + ".")
        : tip?.incoming
          ? supply
          : demand);
  const mid = (left + right) / 2;
  const height = bottom - top;
  const width = right - left;
  p.frame(left, top, width, height, "#192b39", "#977b49", 10);
  p.icon(
    city.arrival
      ? "tavern"
      : showOutbound
        ? goods[outgoing.good]
        : boat
          ? goods[boat.good]
          : (tip?.good ?? "tavern"),
    mid,
    top + height * 0.24,
    Math.min(48, height * 0.24),
    gold,
  );
  p.small(source, mid, top + height * 0.45, 13, gold);
  p.text(
    "“" + line + "”",
    mid,
    top + height * 0.63,
    23,
    cream,
    "center",
    "EB Garamond",
    0,
    400,
    width - 24,
  );
  p.text(
    city.order
      ? city.order.guild +
          " seeks " +
          city.order.remaining +
          " × " +
          goods[city.order.good] +
          " by " +
          date({ day: city.order.until }, false)
      : fieldNews(g.port, g.day),
    mid,
    top + height * 0.82,
    16,
    mint,
    "center",
    "Assistant",
    0,
    500,
    width - 24,
  );
}

function crewTable(
  p: Paint,
  g: Game,
  state: State,
  left: number,
  right: number,
  top: number,
  bottom: number,
  commit: (cue?: Cue) => void,
) {
  const mid = (left + right) / 2,
    width = right - left,
    height = bottom - top;
  const full = g.morale >= 100,
    affordable = g.cash >= roundCost;
  const next = Math.min(100, g.morale + moraleStep);
  const raised = state.boughtRound && (full || affordable);
  const inset = width < 330 ? 15 : 22;
  const compact = height < 195;
  const buttonY = bottom - (compact ? 56 : 68);
  const moraleY = buttonY - (compact ? 24 : 39);
  p.frame(left, top, width, height, "#192b39", "#977b49", 10);
  p.frame(
    left + 5,
    top + 5,
    width - 10,
    height - 10,
    "transparent",
    "#dabb7d44",
    8,
  );
  const room = moraleY - top;
  if (!compact)
    p.icon("tavern", mid, top + room * 0.24, Math.min(45, room * 0.32), gold);
  p.text(
    raised
      ? "“To the captain!”"
      : full
        ? "“Clear skies, Captain.”"
        : "“A long flight, Captain.”",
    mid,
    top + room * (compact ? 0.32 : 0.55),
    compact ? 22 : 28,
    cream,
    "center",
    "EB Garamond",
    0,
    400,
    width - 30,
  );
  const line = raised
    ? "The crew raises a cheer."
    : full
      ? "Your crew is in good spirits."
      : !affordable
        ? "You’re short " + money(roundCost - g.cash)
        : "A round will lift everyone’s spirits.";
  p.text(
    line,
    mid,
    top + room * (compact ? 0.64 : 0.78),
    compact ? 15 : 17,
    !full && !affordable ? coral : cream,
    "center",
    "Assistant",
    0,
    600,
    width - 30,
  );
  p.pair(
    "Crew morale",
    g.morale + "%" + (full ? "" : "  →  " + next + "%"),
    left + inset,
    right - inset,
    moraleY,
    17,
    cream,
    mint,
    0.48,
  );
  p.button(
    full ? "Full morale" : "Buy a round for " + money(roundCost),
    left + inset,
    buttonY,
    width - 2 * inset,
    44,
    full || !affordable
      ? null
      : () => {
          if (buyRound(g)) {
            state.boughtRound = true;
            commit("buy");
          }
        },
    true,
    "Round",
  );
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
  atlasArt: AtlasArt,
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
      atlasArt,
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
  const standingHeight = 28;
  const panel = Math.min(
    h - 6,
    (compact ? 321 : Math.min(430, h * 0.75)) + standingHeight,
  );
  const y = split ? (h - panel) / 2 : h - panel;
  const left = x + 16,
    right = x + width - 16,
    mid = x + width / 2;
  const picW = split ? side : w,
    picH = split ? h : Math.max(y + 55, 165);
  c.fillStyle = "#100f17";
  c.fillRect(0, 0, w, h);
  if (art.naturalWidth) {
    const zoom = state.topic !== undefined && !state.detail;
    const scale =
      Math.max(picW / art.naturalWidth, picH / art.naturalHeight) *
      (zoom ? 1.42 : 1);
    const pw = art.naturalWidth * scale,
      ph = art.naturalHeight * scale;
    const focus = g.port === "Bombay" ? 0.16 : 0.23;
    c.drawImage(
      art,
      (picW - pw) / 2,
      Math.min(0, zoom ? picH * 0.32 - ph * focus : (picH - ph) * 0.13),
      pw,
      ph,
    );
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
  const inHeader = !!state.receipt && !state.detail && !split && y < 70;
  if (!compact) {
    p.small(g.port, left, y + 19, 12, gold, "left");
    info(date(g, false), right - 46, y + 19, cream, 15, 112, "right");
  }
  const choiceOpen =
    state.detail && milestone(state.detail).objective.kind === "choice";
  const short = !split && y < 66;
  const talking = state.topic !== undefined && !state.detail;
  if (!inHeader && !(short && !state.detail && !talking))
    text(
      taverns[g.port],
      left,
      head + (compact ? 0 : 10),
      compact || width < 365 ? 24 : 29,
      width - (choiceOpen ? 86 : 168),
    );
  const hot = p.hit("Close", right - 38, head - 23, 48, 46, close);
  p.ring(right - 14, head, 17, gold, hot ? "#514134" : ink);
  p.icon("close", right - 14, head, 21);
  if (!choiceOpen && !inHeader)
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
  const ry = y + (compact ? 74 : 102) + standingHeight;
  const standingY = ry - 28 - standingHeight / 2 - 3;
  const reputation = g.quests.reputation[g.port];
  p.pair(
    "Reputation in " + g.port,
    String(reputation),
    left,
    right,
    standingY,
    16,
    cream,
    reputation < 0 ? coral : mint,
    0.74,
  );
  p.line(left, ry - 28, right, ry - 28, "#bc965b77");
  const bottom = y + panel - 12;
  const top = ry + 31;
  const back = () => {
    state.detail = undefined;
    commit("tick");
  };
  const finish = (q: Quest, stageId: string) => {
    const delivery = milestone(q);
    if (!deliver(g, q.id, stageId)) return;
    const d = delivery.objective;
    if (!q.intro && d.kind === "delivery") {
      // The keeper can open a ready job directly. Return to the board for the receipt.
      state.detail = undefined;
      const message =
        d.good === null
          ? "“The seal is intact, Captain.”"
          : ([
              "“The dyers send their thanks.”",
              "“The spice merchants thank you.”",
              "“The traders send their thanks.”",
              "“The glassworkers thank you.”",
            ][d.good] ?? "“The goods are safely in.”");
      state.receipt = {
        message,
        fee: rewardText(delivery.rewards),
        until: performance.now() + 4200,
      };
    }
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
    p.text(
      tale.title,
      mid,
      ry,
      compact ? 21 : 24,
      gold,
      "center",
      "EB Garamond",
      0,
      400,
      width - 194,
    );
    if (latest && !ending)
      info(
        "You earned " + latest,
        mid,
        top + 10,
        mint,
        16,
        width - 32,
        "center",
      );
    else p.badge(ending ? "Complete" : when, mid, top + 10, 116);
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
    const optionH = Math.min(74, (space - (compact ? 48 : 75)) / 2);
    const details =
      active && !choice
        ? storyTerms(g, active, latest && due !== undefined ? when : "")
        : [];
    const area =
      space -
      (choice
        ? optionH * 2 + 6
        : ending
          ? 100
          : 68 + Math.max(0, details.length - 1) * 22);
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
        p.pair(
          "Paid",
          rewardText(stage.rewards),
          left + 7,
          right - 7,
          bottom - 88,
          17,
          cream,
          mint,
        );
      const next = nextStory(g);
      if (next)
        p.pair(
          "Next in " + next.from,
          next.title,
          left + 7,
          right - 7,
          bottom - 61,
          16,
          cream,
          gold,
          0.45,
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
        const small = optionH < 58,
          titleY = ty + optionH * (small ? 0.28 : 0.24);
        text(label, left + 12, titleY, small ? 18 : 21, width - 136, ink);
        if (target.rewards)
          p.text(
            rewardText(target.rewards),
            right - 34,
            titleY,
            18,
            ink,
            "right",
            "EB Garamond",
            0,
            400,
            70,
          );
        p.icon("arrow", right - 17, titleY, 17, ink);
        const due = active.legacy ? undefined : deliveryDeadline(g, target);
        const cargo =
          dest.kind === "delivery" && dest.good !== null
            ? dest.quantity + " " + goods[dest.good].toLowerCase()
            : "a letter";
        const phrase =
          "Carry " +
          cargo +
          " to " +
          dest.to +
          (due === undefined ? "" : " by " + date({ day: due }, false)) +
          ".";
        const fee = deposit
          ? "Deposit " + money(deposit)
          : "No deposit needed.";
        info(
          phrase,
          left + 12,
          ty + optionH * (small ? 0.72 : 0.55),
          "#14584b",
          small ? 14 : 16,
          width - (small && (deposit || reason) ? 156 : 56),
        );
        if (!small || deposit || reason)
          info(
            reason || fee,
            small ? right - 10 : left + 12,
            ty + optionH * (small ? 0.72 : 0.83),
            reason ? "#92291c" : "#69412a",
            small ? 13 : 15,
            small ? 97 : width - 56,
            small ? "right" : "left",
          );
      });
    } else if (active) {
      const d = stage.objective;
      details.forEach(([label, value], i) =>
        p.pair(
          label,
          value,
          left + 6,
          right - 6,
          bottom - 59 - 22 * (details.length - i - 1),
          16,
          cream,
          gold,
          0.56,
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
  const receipt = state.receipt;
  if (receipt) {
    // On very short screens use the tavern heading so the toast never hides a job.

    const target = split ? side / 2 : mid;
    const span = inHeader
      ? width - 12
      : Math.min(414, (split ? side : width) - 22);
    const cy = split ? h - 42 : inHeader ? head : y - 40;
    const ax = target - span / 2;
    const tall = span < 295 && !inHeader;
    p.frame(
      ax,
      cy - (tall ? 32 : 24),
      span,
      tall ? 64 : 48,
      "#111e2cfa",
      gold,
      8,
    );
    if (tall) {
      p.text(
        receipt.message,
        target,
        cy - 11,
        18,
        cream,
        "center",
        "EB Garamond",
        0,
        400,
        span - 12,
      );
      info("+" + receipt.fee, target, cy + 13, mint, 17, span - 12, "center");
    } else {
      text(receipt.message, ax + 13, cy, 19, span - (inHeader ? 137 : 106));
      info(
        "+" + receipt.fee,
        ax + span - (inHeader ? 57 : 14),
        cy,
        mint,
        18,
        77,
        "right",
      );
    }
    if (inHeader) p.icon("close", right - 14, head, 21);
  }
  const talk = (topic?: Topic) => {
    state.tab = 0;
    state.topic = topic;
    commit("tick");
  };
  if (!state.receipt && !talking) {
    const bx = short ? left : picW / 2 - 94,
      by = short ? head - 16 : (split ? h : y) - 60;
    const bw = short ? Math.min(180, width - 162) : 188;
    const hot = p.hit("Keeper", bx, by, bw, 44, () => talk("greeting"));
    p.frame(bx, by, bw, 42, hot ? "#46352d" : "#161723ed", gold, 10);
    p.text(
      hostLabel(g),
      bx + bw / 2 - 9,
      by + 22,
      20,
      cream,
      "center",
      "EB Garamond",
      0,
      400,
      bw - 43,
    );
    p.icon("arrow", bx + bw - 20, by + 21, 16, gold);
  }
  p.tabs(
    ["Jobs", "Rumours", "Crew"],
    talking ? -1 : state.tab,
    left,
    ry - 21,
    right - left,
    (tab) => {
      state.topic = undefined;
      state.tab = tab;
      commit("tick");
    },
  );
  const inspectJob = (job: ReturnType<typeof tavernJobs>[number]) => {
    state.topic = undefined;
    state.tab = 0;
    if ("id" in job) state.detail = job;
    else state.offer = { job, openedAt: performance.now() };
    commit("tick");
  };
  if (state.topic !== undefined) {
    keeperTalk(p, g, state.topic, left, right, top, bottom, talk, inspectJob);
    return;
  }
  if (state.tab === 1) {
    localNews(p, g, left, right, top, bottom);
    return;
  }
  if (state.tab === 2) {
    crewTable(p, g, state, left, right, top, bottom, commit);
    return;
  }

  const jobs = tavernJobs(g);
  const size = bottom - top >= 268 ? 3 : bottom - top >= 186 ? 2 : 1;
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
              commit("tick");
            },
      );
    }
    info(
      "Page " + (state.page + 1) + " of " + pages,
      mid,
      bottom - 21,
      gold,
      16,
      width - 160,
      "center",
    );
  }
  const cardH = Math.min(134, (end - top + 8) / Math.max(1, page.length) - 8);
  page.forEach((job, i) => {
    const q = "id" in job ? job : undefined;
    const m = milestone(job),
      d = m.objective;
    const due = q ? q.due : deliveryDeadline(g, m);
    const when =
      due === undefined ? "Untimed" : "By " + date({ day: due }, false);
    const ty = top + i * (cardH + 8),
      cy = ty + cardH / 2;
    const bw = width < 365 ? 74 : 86,
      bx = right - bw - 10;
    const base = left + 12,
      available = bx - base - 10;
    const gap = Math.min(27, cardH * 0.275);
    const inspect = () => inspectJob(job);
    const id = q ? "Job " + q.id + "/" + m.id : "Offer " + job.key;
    const away = q && questStop(q) !== g.port;
    const delivery = q && !away && !q.pickup && d.kind === "delivery";
    const need = delivery ? missing(g, q) : 0;
    const space = delivery ? rewardSpace(g, m) : 0;
    const reason = delivery
      ? need
        ? "Missing " + need + " × " + goods[d.good!]
        : space
          ? "Free " + space + " kg first"
          : ""
      : q?.pickup && !away
        ? blocked(g, m)
        : "";
    let label: string, line: string, note: string;
    let action: (() => void) | null;
    if (away) {
      label = "Details";
      line = "In Progress · " + questStop(q);
      note = q.pickup
        ? "Collect freight"
        : job.intro
          ? "Story quest"
          : d.kind === "delivery" && d.good !== null
            ? d.quantity + " × " + goods[d.good]
            : "Sealed letter";
      action = inspect;
    } else if (delivery) {
      label = "Deliver";
      line = "Ready in " + d.to;
      note =
        d.good === null ? "Sealed letter" : d.quantity + " × " + goods[d.good];
      action = reason ? null : () => finish(q, m.id);
    } else if (q?.pickup) {
      label = "Collect";
      line = d.to;
      note = "Collect freight";
      action = reason
        ? null
        : () => {
            if (pickup(g, q.id)) {
              state.detail = q;
              commit("open");
            }
          };
    } else if (d.kind === "choice") {
      label = "Choose";
      line = "Your decision";
      note = "Story quest";
      action = inspect;
    } else {
      label = "Read";
      line = d.to;
      note = job.intro
        ? "Story quest"
        : d.kind !== "delivery" || d.good === null
          ? "Sealed letter"
          : d.quantity +
            " " +
            goods[d.good] +
            " (" +
            weight[d.good] * d.quantity +
            " kg)";
      action = inspect;
    }
    const hot =
      (!q || job.intro || away) &&
      p.hit("Read " + id, left, ty, bx - left - 3, cardH, inspect);
    p.frame(
      left,
      ty,
      width - 32,
      cardH,
      hot ? "#ffedc5" : away ? "#d6dfbe" : reason ? "#e2d4b9" : "#f5deb1",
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
    const fee = rewardText(m.rewards?.filter((r) => r.kind === "silver"));
    const badgeW = Math.min(away ? 76 : 94, available * 0.46);
    info(line, base, cy + 1, "#14584b", 15, available - badgeW - 5);
    const today = due === g.day;
    p.badge(
      d.kind === "choice" ? "Choice" : today ? "Due today" : when,
      bx - 10 - badgeW / 2,
      cy,
      badgeW,
      today ? "#85311a" : "#14584b",
      today ? "#edc59c" : "#d6dfbe",
      14,
    );
    info(
      reason || note,
      base,
      cy + gap,
      reason ? "#952e21" : "#583922",
      15,
      available - (fee ? 61 : 0),
    );
    if (fee)
      p.text(fee, bx - 10, cy + gap, 18, ink, "right", "Assistant", 0, 700, 59);
    p.button(label, bx, cy - 22, bw, 44, action, !!delivery, id);
  });
}
