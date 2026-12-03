export type AccountBalance = {
  code: string;
  name: string;
  type: string;
  debit: number;
  credit: number;
};
export function financialStatements(accounts: AccountBalance[]) {
  let income = 0,
    expenses = 0,
    assets = 0,
    liabilities = 0,
    equity = 0;
  for (const a of accounts) {
    if (a.type === "income") income += a.credit - a.debit;
    if (a.type === "expense") expenses += a.debit - a.credit;
    if (a.type === "asset") assets += a.debit - a.credit;
    if (a.type === "liability") liabilities += a.credit - a.debit;
    if (a.type === "equity") equity += a.credit - a.debit;
  }
  const profit = income - expenses;
  return {
    income,
    expenses,
    profit,
    assets,
    liabilities,
    equity: equity + profit,
    balanced: Math.abs(assets - liabilities - equity - profit) < 0.01,
  };
}
export function subscriptionAllowsOperations(
  status: string,
  businessStatus: string,
  expiresAt: string,
  graceDays: number,
  now: number,
) {
  return (
    businessStatus === "active" &&
    ["active", "trialing"].includes(status) &&
    new Date(expiresAt).getTime() + graceDays * 86400000 > now
  );
}
export function validateProofFile(type: string, size: number) {
  return (
    size <= 5 * 1024 * 1024 &&
    ["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(type)
  );
}
