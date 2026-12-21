import type { Game } from "./game";
import { money, ports, record } from "./world";
import { upgrade, warehouses } from "./storage";

export const installment = 500;
const month = 30;
const interestUnits = 1000;
export function monthlyInterest(principal: number) {
  return principal / 10;
}
type Advance = { amount: number; next: number };
// The previous save format kept accrued interest in thousandths of a rupee.
type Loan = { principal: number; interest: number; advances?: Advance[] };
export function openBanks() {
  const loan = (): Loan => ({ principal: 0, interest: 0 });
  return { Bombay: loan(), Goa: loan(), Colombo: loan() };
}

// Each draw gets a full month before its first charge, even when a previous
// draw is due tomorrow. Old balances start a new cycle on migration.
function advances(loan: Loan, day: number) {
  return (loan.advances ??= loan.principal
    ? [{ amount: loan.principal, next: day + month }]
    : []);
}
export function accrue(g: Game) {
  for (const p of ports) {
    const loan = g.banks[p];
    if (!loan.principal) continue;
    for (const draw of advances(loan, g.day - 1)) {
      if (g.day < draw.next) continue;
      loan.interest += monthlyInterest(draw.amount) * interestUnits;
      draw.next += month;
    }
  }
}

export function bank(g: Game) {
  const { principal, interest, advances } = g.banks[g.port];
  const rep = g.quests.reputation[g.port];
  const ceiling =
    rep < 0 ? 0 : rep < 6 ? 3000 : rep < 15 ? 6000 : rep < 30 ? 15000 : 60000;
  const accrued = Math.ceil(interest / interestUnits);
  const due = principal + accrued;
  const credit = Math.max(
    0,
    Math.floor((ceiling - due) / installment) * installment,
  );
  const payment = Math.min(installment, due);
  return {
    principal,
    accrued,
    due,
    ceiling,
    credit,
    payment,
    next: principal
      ? advances?.length
        ? Math.min(...advances.map((a) => a.next))
        : g.day + month
      : undefined,
  };
}

export function borrow(g: Game, n = installment) {
  if (
    g.flight ||
    !Number.isSafeInteger(n) ||
    n <= 0 ||
    n % installment ||
    n > bank(g).credit
  )
    return false;
  const loan = g.banks[g.port];
  advances(loan, g.day).push({ amount: n, next: g.day + month });
  loan.principal += n;
  g.cash += n;
  record(g, "Borrowed " + money(n) + " in " + g.port);
  return true;
}

export function repay(g: Game, n = bank(g).payment) {
  const { due } = bank(g);
  if (
    g.flight ||
    !Number.isSafeInteger(n) ||
    n <= 0 ||
    n > g.cash ||
    n > due ||
    (n !== due && n % installment)
  )
    return false;
  const loan = g.banks[g.port];
  const draws = advances(loan, g.day);
  // Retire the oldest principal first. Any remainder pays accrued charges.
  let left = n;
  while (left && draws.length) {
    const draw = draws[0];
    const paid = Math.min(left, draw.amount);
    draw.amount -= paid;
    left -= paid;
    loan.principal -= paid;
    if (!draw.amount) draws.shift();
  }
  loan.interest = Math.max(0, loan.interest - left * interestUnits);
  g.cash -= n;
  record(g, "Repaid " + money(n) + " in " + g.port);
  return true;
}

export function propertyOffer(g: Game, level: number) {
  const s = g.region.stores[g.port];
  const cost = warehouses[level].cost - (s ? warehouses[s.level].cost : 0);
  const short =
    Math.ceil(Math.max(0, cost - g.cash) / installment) * installment;
  return {
    cost,
    short,
    allowed: !g.flight && cost > 0 && short <= bank(g).credit,
  };
}

export function buyWarehouse(g: Game, level: number, approvedLoan: number) {
  if (!Number.isInteger(level) || !warehouses[level]) return false;
  const { short, allowed } = propertyOffer(g, level);
  if (!allowed || short !== approvedLoan) return false;
  if (short && !borrow(g, short)) return false;
  return upgrade(g, level);
}
