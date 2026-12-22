import {
  bank,
  installment,
  monthlyInterest,
  borrow,
  repay,
  buyWarehouse,
  propertyOffer,
} from "./bank";
import {
  type Game,
  goods,
  grain,
  goats,
  load,
  weight,
  date,
  money,
  waitDays,
  quote,
} from "./game";
import { owned } from "./freight";
import { commission, courts, fieldNews, fields } from "./region";
import { audience, supplyCourt, freePort, relief } from "./court";
import { warehouses, storageLimit, fees, transfer } from "./storage";
import { cream, gold, silver, type Paint } from "./paint";

export class Commerce {
  private tab = 0;
  private good = grain;
  private quantity = 1;
  private waiting = 0;
  private property?: number;

  showProperties() {
    this.tab = 1;
  }

  draw(
    p: Paint,
    g: Game,
    view: "Court" | "Bank" | "Warehouse",
    visit: (next: "Warehouse" | "Bank") => void,
    x: number,
    y: number,
    w: number,
    h: number,
    redraw: () => void,
    change: () => void,
  ) {
    const mid = x + w / 2,
      city = g.region.cities[g.port],
      store = g.region.stores[g.port];
    const court = view === "Court";
    const tabs =
      view === "Bank"
        ? ["Loans", "Warehouse"]
        : court
          ? ["Decrees", "Audience"]
          : store
            ? ["Store", "Collect", "Expand", "Wait"]
            : ["Buy space", "Wait"];
    p.tabs(tabs, this.tab, x, y, w, (i) => {
      this.tab = i;
      this.property = undefined;
      this.quantity = 1;
      this.waiting = 0;
      redraw();
    });
    const top = y + 43,
      height = h - 43,
      compact = height < 270;
    const at = (f: number) => top + height * f;
    const line = (text: string, f: number, size = 17, color = cream) => {
      p.text(
        text,
        mid,
        at(f),
        compact ? Math.min(16, size) : size,
        color,
        "center",
        size > 19 ? "EB Garamond" : "Assistant",
        0,
        500,
        w - 4,
      );
    };
    const commit = (success: boolean) => {
      if (!success) return;
      this.quantity = 1;
      this.waiting = 0;
      change();
    };
    const button = (
      text: string,
      f: number,
      action: (() => boolean) | null,
    ) => {
      p.button(
        text,
        x,
        at(f) - 20,
        w,
        40,
        action ? () => commit(action()) : null,
        true,
      );
    };
    const selector = (
      fraction: number,
      n: number,
      max: number,
      step: number,
      label: string,
      set: (value: number) => void,
    ) => {
      const by = at(fraction) - 19;
      const select = (value: number) => () => {
        set(value);
        redraw();
      };
      p.button(
        "−",
        x,
        by,
        42,
        38,
        n > 1 ? select(Math.max(1, Math.floor((n - 1) / step) * step)) : null,
      );
      p.button(
        "+",
        x + w - 108,
        by,
        42,
        38,
        n < max
          ? select(Math.min(max, (Math.floor(n / step) + 1) * step))
          : null,
      );
      p.button("Max", x + w - 60, by, 60, 38, max ? select(max) : null);
      p.text(label, mid - 33, by + 19, 19);
    };
    const dateLabel =
      g.port + "   ·   " + date(g, false, "short") + "   ·   " + money(g.cash);
    const tab = tabs[this.tab];
    if (court) {
      const { ruler, motto } = courts[g.port];
      const {
        rep,
        n,
        eligible,
        price,
        admitted,
        open,
        relief: canFeed,
      } = audience(g);
      line(
        g.port + "   ·   Reputation " + rep + "   ·   " + date(g, false),
        0.08,
        16,
        gold,
      );
      if (tab === "Decrees") {
        line(city.law, 0.23, 26);
        const lawText = {
          "Grain reserved":
            "Grain is reserved. The Atlas can still supply your crew.",
          "10% purchase duty":
            "All purchases include a tenth for the treasury.",
          "Free port":
            "Merchants pay 98% of the asking price on returned lots.",
          "Grain price ceiling":
            "The court caps grain prices to keep bread affordable.",
          "Open trade": "Merchants trade freely at the regular market rates.",
        };
        line(
          city.order && city.law === "Open trade"
            ? "The guild reserves all local " +
                goods[city.order.good].toLowerCase() +
                ". Bring your own."
            : lawText[city.law],
          0.36,
          16,
        );
        line(fieldNews(g.port, g.day), 0.5, 17, gold);
        const month = new Date(
          Date.UTC(1805, fields(g.port, g.day).next - 1),
        ).toLocaleString("en-GB", { month: "long", timeZone: "UTC" });
        line(
          "Harvest in " + month + "   ·   " + city.reserve + " lots in reserve",
          0.62,
          16,
          silver,
        );
        line(
          city.order
            ? city.order.guild +
                " needs " +
                city.order.remaining +
                " × " +
                goods[city.order.good]
            : "No guild orders today",
          0.76,
          18,
        );
        line(
          admitted
            ? "Audience granted with " + ruler
            : "Reach 6 Reputation to meet " + ruler,
          0.91,
          17,
          gold,
        );
        return;
      }
      if (!admitted) {
        p.icon("court", mid, at(0.26), compact ? 36 : 56);
        line("An audience with " + ruler, 0.46, 24);
        line("You need 6 Reputation in " + g.port + ".", 0.62, 18, gold);
        line("Complete jobs at the Tavern to earn a hearing.", 0.78, 16);
        return;
      }
      line(ruler + "   ·   “" + motto + "”", 0.205, 18);
      const o = city.order;
      line(
        o
          ? o.title + "   ·   by " + date({ day: o.until }, false)
          : "No commission today",
        0.33,
        21,
        gold,
      );
      line(
        o
          ? o.remaining +
              " × " +
              goods[o.good] +
              " at " +
              money(price) +
              (o.good === grain
                ? " each   ·   Eligible "
                : " each   ·   You hold ") +
              eligible
          : "Return when a new commission is posted.",
        0.44,
        16,
      );
      if (o)
        button(
          n
            ? "Supply " + n + " for " + money(n * price)
            : "Bring " + goods[o.good],
          0.595,
          n ? () => supplyCourt(g) : null,
        );
      const nextCycle = Math.floor((g.day + 10) / 16);
      const next = commission(g.port, nextCycle);
      line(
        o?.good === grain && o.remaining >= 3
          ? "Or donate to release " +
              Math.min(city.reserve, 12) +
              " more lots from the granary."
          : rep >= 15
            ? "Next request on " +
              date({ day: nextCycle * 16 + 6 }, false) +
              "   ·   " +
              goods[next.good]
            : "At 15 Reputation, earn 25% more and hear plans early.",
        0.75,
        15,
        silver,
      );
      if (o?.good === grain && o.remaining >= 3)
        button(
          "Give 3 grain · +3 Reputation",
          0.895,
          canFeed ? () => relief(g) : null,
        );
      else if (open)
        button("Request 7 days of free trade", 0.895, () => freePort(g));
      else
        line(
          rep < 30 ? "At 30 Reputation you can request free trade." : city.law,
          0.9,
          16,
          gold,
        );
      return;
    }
    line(dateLabel, 0.075, 16, gold);
    if (tab === "Wait") {
      const timed = g.quests.active
        .filter((q) => q.due !== undefined)
        .sort((a, b) => a.due! - b.due!)[0];
      line(fieldNews(g.port, g.day), 0.22, 18);
      line(
        timed
          ? "Next job due " + date({ day: timed.due! }) + ". Late jobs expire."
          : "No timed jobs in progress.",
        0.35,
        16,
        timed ? "#ffba91" : cream,
      );
      line("Markets, interest, fees and spoilage continue.", 0.46, 16, silver);
      [1, 7, 30].forEach((days, i) => {
        const bw = (w - 12) / 3;
        p.button(
          days + " day" + (i ? "s" : ""),
          x + i * (bw + 6),
          at(0.615) - 20,
          bw,
          40,
          () => {
            this.waiting = days;
            redraw();
          },
          days === this.waiting,
        );
      });
      button(
        this.waiting
          ? "Wait until " + date({ day: g.day + this.waiting }, false)
          : "Choose a duration",
        0.88,
        this.waiting ? () => waitDays(g, this.waiting) : null,
      );
      return;
    }
    if (view === "Warehouse" && (!store || tab === "Expand")) {
      p.icon("warehouse", mid, at(0.26), compact ? 36 : 56);
      line(
        store ? "More room for your cargo" : "Private storage in " + g.port,
        0.46,
        23,
      );
      line(
        store
          ? "Trade in your current deed for credit."
          : "A 2,000 kg warehouse costs " + money(3000) + ".",
        0.59,
      );
      line("The local bank handles purchases and financing.", 0.71, 16, silver);
      p.button(
        "Visit Bank",
        x,
        at(0.885) - 20,
        w,
        40,
        () => visit("Bank"),
        true,
      );
      return;
    }
    if (view === "Bank" && tab !== "Warehouse") {
      const { principal, accrued, due, ceiling, credit, payment, next } =
        bank(g);
      line("You owe " + money(due), 0.22, 26);
      line(
        money(principal) + " principal   ·   " + money(accrued) + " interest",
        0.35,
        17,
        silver,
      );
      line(
        ceiling
          ? "Available credit   ·   " + money(credit)
          : "Restore local Reputation to borrow again.",
        0.47,
        17,
        gold,
      );
      line("10% per month   ·   Rs 50 per Rs 500 borrowed", 0.6, 16);
      line(
        next !== undefined
          ? "Next interest charge on " + date({ day: next })
          : "Interest applies to principal only.",
        0.71,
        16,
        silver,
      );
      const bw = (w - 10) / 2,
        by = at(0.88) - 21;
      p.button(
        "Borrow " + money(installment),
        x,
        by,
        bw,
        42,
        credit >= installment ? () => commit(borrow(g)) : null,
        true,
      );
      p.button(
        "Repay " + money(payment || installment),
        x + bw + 10,
        by,
        bw,
        42,
        payment && g.cash >= payment ? () => commit(repay(g)) : null,
        true,
      );
      return;
    }
    if (view === "Bank") {
      if (this.property !== undefined) {
        const level = this.property;
        const { cost, short, allowed } = propertyOffer(g, level);
        line(
          warehouses[level].kg.toLocaleString("en-GB") +
            " kg   ·   " +
            money(cost),
          0.22,
          23,
        );
        line(
          "Your cash " + money(g.cash) + "   ·   New loan " + money(short),
          0.35,
          17,
        );
        line(
          short
            ? "Monthly interest on this loan is " +
                money(monthlyInterest(short)) +
                "."
            : "No new loan needed.",
          0.47,
          16,
          silver,
        );
        line(
          allowed
            ? "Cash left " +
                money(g.cash - cost + short) +
                "   ·   Total owed " +
                money(bank(g).due + short)
            : "Short " +
                money(short - bank(g).credit) +
                " after available credit",
          0.59,
          16,
          gold,
        );
        p.button("Back", x, at(0.81) - 21, 83, 42, () => {
          this.property = undefined;
          redraw();
        });
        p.button(
          short ? "Borrow & buy" : "Buy for cash",
          x + 92,
          at(0.81) - 21,
          w - 92,
          42,
          allowed
            ? () => {
                if (buyWarehouse(g, level, short)) {
                  change();
                  visit("Warehouse");
                }
              }
            : null,
          true,
        );
        return;
      }
      line(
        store
          ? "Trade in your current warehouse"
          : "Private storage in " + g.port,
        0.205,
        22,
      );
      line("Pay Rs 1 per tonne per day, rounded up at pickup.", 0.32, 16);
      line("Grain spoils. No livestock or freight.", 0.415, 16, silver);
      warehouses.forEach(({ kg }, level) => {
        const { cost: diff, allowed: enabled } = propertyOffer(g, level);
        const label =
          kg.toLocaleString("en-GB") +
          " kg   ·   " +
          (diff > 0 ? money(diff) : diff === 0 ? "Owned" : "Included");
        const by = at(0.55 + level * 0.175);
        p.button(
          "",
          x,
          by - Math.min(21, height * 0.078),
          w,
          Math.min(42, height * 0.156),
          diff > 0
            ? () => {
                this.property = level;
                redraw();
              }
            : diff === 0
              ? () => visit("Warehouse")
              : null,
          enabled,
          label,
        );
        p.text(
          label,
          mid,
          by,
          compact ? 16 : 19,
          enabled ? "#36241c" : silver,
          "center",
          "Assistant",
          0,
          600,
          w - 8,
        );
      });
      return;
    }

    if (!store) return;
    const i = this.good,
      pickup = tab === "Collect",
      stored = store.cargo[i];
    const max = storageLimit(g, i, pickup);
    const n = Math.min(max, this.quantity);
    line(
      load(store) + " / " + warehouses[store.level].kg + " kg stored",
      0.18,
      16,
      silver,
    );
    for (const dir of [-1, 1]) {
      p.button(
        dir === 1 ? "›" : "‹",
        dir === 1 ? x + w - 44 : x,
        at(0.32) - 20,
        44,
        40,
        () => {
          do {
            this.good = (this.good + dir + goods.length) % goods.length;
          } while (this.good === goats);
          this.quantity = 1;
          redraw();
        },
      );
    }
    line(goods[i] + "   ·   " + weight[i] + " kg", 0.32, 22, gold);
    line(
      "Aboard " +
        owned(g, i) +
        "   ·   Stored " +
        stored +
        "   ·   Bid " +
        money(quote(g, i, true)),
      0.455,
      16,
    );
    line(
      stored
        ? "Break-even " +
            money(
              Math.ceil((store.basis[i] + fees(store, i, stored)) / stored),
            ) +
            " / lot including " +
            money(fees(store, i, stored)) +
            " fees"
        : i === grain
          ? "Spoilage after 300 lot-days"
          : "No spoilage",
      0.56,
      15,
      silver,
    );
    selector(0.705, n, max, 1, n + " / " + max, (v) => (this.quantity = v));
    button(
      tab +
        " " +
        n +
        (pickup ? "   ·   " + money(fees(store, i, n)) + " fees" : ""),
      0.9,
      n ? () => transfer(g, i, n, pickup) : null,
    );
  }
}
