import { type Game, type Port, route, ports, date, money } from "./game";
import { courierRumour } from "./economy";
import { type Paint, gold, cream } from "./paint";
import {
  milestone,
  questStop,
  tavernJobs,
  type Quest,
  type Definition,
} from "./quests";

type Reply = [string, () => void];

// Keep a single tap target for each response, including long job names.
function choices(
  p: Paint,
  x: number,
  y: number,
  w: number,
  height: number,
  replies: Reply[],
) {
  const row = Math.min(55, height / replies.length);
  replies.forEach(([label, run], i) => {
    const top = y + i * row;
    const hot = p.hit(label, x, top, w, row, run);
    p.frame(
      x,
      top + 2,
      w,
      row - 4,
      hot ? "#3c3940" : "#1e2938",
      hot ? gold : "#95734d",
      6,
    );
    p.text(
      label,
      x + 16,
      top + row / 2 + 1,
      row < 45 ? 17 : 20,
      cream,
      "left",
      "EB Garamond",
      0,
      400,
      w - 58,
    );
    p.icon("arrow", x + w - 22, top + row / 2, 17, gold);
  });
}

export class DragonTalk {
  private to?: Port;
  private packing = false;

  draw(
    p: Paint,
    g: Game,
    left: number,
    right: number,
    y: number,
    h: number,
    refresh: () => void,
  ) {
    const mid = (left + right) / 2,
      width = right - left;
    const to = this.to;
    const change = (port?: Port, packing = false) => {
      this.to = port;
      this.packing = packing;
      refresh();
    };
    let lines: string[], replies: Reply[];
    if (!to) {
      const tip = courierRumour(g);
      lines = tip
        ? tip.until
          ? [
              `A courier dragon left ${tip.port}`,
              tip.age === 1
                ? "yesterday. She heard the guild"
                : tip.age + " days ago. She heard the guild",
              "wanted " +
                tip.good +
                " by " +
                date({ day: tip.until }, false) +
                ".",
            ]
          : [
              `A courier dragon from ${tip.port}`,
              `told me ${tip.good} fetched a fine price`,
              `when she was there ${tip.age === 1 ? "yesterday" : `${tip.age} days ago`}.`,
            ]
        : ["The courier dragons haven’t", "brought me any trade tips yet."];
      replies = ports
        .filter((port) => port !== g.port)
        .map((port) => [
          "How’s the flight to " + port + "?",
          () => change(port),
        ]);
    } else {
      const trip = route(g, to, this.packing);
      const { days, wind, risk, crew, dragon, cost, unavailable, space } = trip;
      const meals = [
        crew && crew + " grain",
        dragon && dragon + " goat" + (dragon === 1 ? "" : "s"),
      ]
        .filter(Boolean)
        .join(" and ");
      lines = this.packing
        ? [
            risk ? "I’d pack for a storm day, too." : "It’s a short hop.",
            meals
              ? "We still need " + meals + "."
              : "We’ve enough grain and goats.",
            !meals
              ? "Save the space for trade."
              : unavailable
                ? "The market’s short of supplies."
                : space
                  ? "Free " + space + " kg before we buy."
                  : cost > g.cash
                    ? "We’re short of silver."
                    : "That’ll cost " + money(cost),
          ]
        : [
            wind === "Headwind"
              ? "We’ll fight the wind all the way."
              : wind === "Tailwind"
                ? "The wind’s at our backs."
                : "The wind’s across our wings.",
            "I’d give it " +
              days +
              " day" +
              (days === 1 ? "" : "s") +
              " to " +
              to +
              ".",
            risk
              ? "Storm risk is " + risk + "%. Allow another day."
              : "We should beat the weather.",
          ];
      replies = [
        [
          this.packing ? "And the winds?" : "What should we pack?",
          () => change(to, !this.packing),
        ],
        ["Back to the couriers", () => change()],
      ];
    }
    const rows = Math.min(108, h * 0.41);
    const center = y + (h - rows) / 2;
    if (h > 270) {
      p.small(to ? "Passage to " + to : "Indigo dragon", mid, y + 23, 12);
      p.diamond(mid, y + 46, 5);
    }
    lines.forEach((s, i) =>
      p.text(
        s,
        mid,
        center +
          (h > 270 ? 16 : 0) +
          (i - (lines.length - 1) / 2) * (h > 245 ? 26 : 21),
        width < 330 ? 19 : 22,
        i === 2 ? gold : cream,
        "center",
        "EB Garamond",
        0,
        400,
        width,
      ),
    );
    choices(p, left, y + h - rows, width, rows, replies);
  }
}

const hosts = {
  Bombay: {
    name: "Yusuf",
    welcome: "A cup of lime water, Captain?",
    tale: [
      "See the kite above the quay?",
      "My boy flies it when the tide turns.",
      "Asha caught it once. He still boasts.",
    ],
  },
  Goa: {
    name: "Rosa",
    welcome: "Come in. The curry’s still hot.",
    tale: [
      "A porter paid me in pepper once.",
      "I cooked the whole debt in a week.",
      "That’s how the place got its name.",
    ],
  },
  Colombo: {
    name: "Sunil",
    welcome: "Sit by the lamp, Captain.",
    tale: [
      "Each boat has a lantern at the bar.",
      "When a crew comes home, I light it.",
      "See that one? Three years dark.",
    ],
  },
};
export type Topic = "greeting" | "tale" | number;

export function hostLabel(g: Game) {
  return "Talk to " + hosts[g.port].name;
}

function signed(job: Quest | Definition): job is Quest {
  return "id" in job;
}

export function keeperTalk(
  p: Paint,
  g: Game,
  topic: Topic,
  left: number,
  right: number,
  top: number,
  bottom: number,
  change: (next?: Topic) => void,
  inspect: (job: Quest | Definition) => void,
) {
  const host = hosts[g.port],
    rep = g.quests.reputation[g.port],
    jobs = tavernJobs(g);
  const { flags } = g.quests;
  const job = typeof topic === "number" ? jobs[topic] : undefined;
  const width = right - left,
    mid = (left + right) / 2;
  const height = bottom - top,
    rows = Math.min(159, height * 0.59);
  let lines: string[], replies: Reply[];
  if (job && typeof topic === "number") {
    const active = signed(job);
    const dest = active ? questStop(job) : milestone(job).objective.to;
    lines = [
      active ? "You’ve signed for this one." : "I’ve a commission for you.",
      job.title,
      dest === g.port ? "You can see to it here." : "Next stop, " + dest + ".",
    ];
    replies = [
      [active ? "Review the job" : "Read the terms", () => inspect(job)],
    ];
    if (jobs.length > 1)
      replies.push([
        "What else is there?",
        () => change((topic + 1) % jobs.length),
      ]);
    replies.push(["Back to the board", () => change()]);
  } else if (topic === "tale") {
    lines = host.tale;
    replies = [["Back to the board", () => change()]];
    if (jobs.length) replies.unshift(["Any work for me?", () => change(0)]);
  } else {
    const news =
      flags.reef === "lit" && g.port === "Colombo"
        ? "That reef light is burning bright."
        : flags.chart === "printed"
          ? "I’ve got Vara’s chart above the bar."
          : flags.chart === "filed"
            ? "Vara’s name is in the registry now."
            : rep < 0
              ? "Folk here remember a broken promise."
              : rep > 0
                ? "Your name carries weight here."
                : host.welcome;
    lines = [
      news,
      jobs.some(signed)
        ? "Shall we go over your papers?"
        : "What brings you to my table?",
    ];
    replies = [];
    if (jobs.length) replies.push(["Any work for me?", () => change(0)]);
    replies.push(
      ["Tell me about this place.", () => change("tale")],
      ["Back to the board", () => change()],
    );
  }
  const space = height - rows;
  const gap = Math.min(24, (space - 21) / lines.length);
  p.small(host.name, mid, top + 10, 13);
  lines.forEach((s, i) =>
    p.text(
      s,
      mid,
      top + 21 + (space - 21) / 2 + (i - (lines.length - 1) / 2) * gap,
      gap < 19 ? 16 : 21,
      i === 1 && job ? gold : cream,
      "center",
      "EB Garamond",
      0,
      400,
      width,
    ),
  );
  choices(p, left, bottom - rows, width, rows, replies);
}
