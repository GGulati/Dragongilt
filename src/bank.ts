import type { Game } from "./game";
import { money, ports, record } from "./world";
import { upgrade, warehouses } from "./storage";

type Loan = { principal: number; interest: number };
export function openBanks() {
  const loan = (): Loan => ({ principal: 0, interest: 0 });
  return { Bombay: loan(), Goa: loan(), Colombo: loan() };
}

// Interest is kept in thousandths of a rupee until repayment. Only
// principal accrues interest, even when the captain is away for months.
export function accrue(g: Game) {
  for (const p of ports) {
    const loan = g.banks[p];
    loan.interest += loan.principal;
  }
}

export function bank(g: Game) {
  const { principal, interest } = g.banks[g.port];
  const rep = g.quests.reputation[g.port];
  const ceiling =
    rep < 0 ? 0 : rep < 6 ? 3000 : rep < 15 ? 6000 : rep < 30 ? 15000 : 60000;
  const accrued = Math.ceil(interest / 1000);
  const due = principal + accrued;
  return {
    principal,
    accrued,
    due,
    ceiling,
    credit: Math.max(0, ceiling - due),
    repayable: Math.min(g.cash, due),
  };
}

export function borrow(g: Game, n: number) {
  if (g.flight || !Number.isSafeInteger(n) || n < 1 || n > bank(g).credit)
    return false;
  g.banks[g.port].principal += n;
  g.cash += n;
  record(g, "Borrowed " + money(n) + " in " + g.port);
  return true;
}

export function repay(g: Game, n: number) {
  const { repayable, accrued } = bank(g);
  if (g.flight || !Number.isSafeInteger(n) || n < 1 || n > repayable)
    return false;
  const loan = g.banks[g.port];
  const charge = Math.min(accrued, n);
  loan.interest = Math.max(0, loan.interest - charge * 1000);
  loan.principal -= n - charge;
  g.cash -= n;
  record(g, "Repaid " + money(n) + " in " + g.port);
  return true;
}

export function propertyOffer(g: Game, level: number) {
  const s = g.region.stores[g.port];
  const cost = warehouses[level].cost - (s ? warehouses[s.level].cost : 0);
  const short = Math.max(0, cost - g.cash);
  return {
    cost,
    short,
    allowed: !g.flight && cost > 0 && short <= bank(g).credit,
  };
}

// Validate the loan and deed together. Never borrow more than the
// shortfall shown on the confirmation screen.
export function buyWarehouse(g: Game, level: number, approvedLoan: number) {
  if (!Number.isInteger(level) || !warehouses[level]) return false;
  const { short, allowed } = propertyOffer(g, level);
  if (!allowed || short !== approvedLoan) return false;
  if (short && !borrow(g, short)) return false;
  return upgrade(g, level);
}
