import { describe, it, expect } from "vitest";
import {
  financialStatements,
  subscriptionAllowsOperations,
  validateProofFile,
} from "@/lib/financial-rules";
describe("Financial accuracy", () => {
  it("includes cost of sales in net profit", () => {
    const result = financialStatements([
      { code: "1000", name: "Cash", type: "asset", debit: 11800, credit: 2000 },
      { code: "1200", name: "Stock", type: "asset", debit: 6000, credit: 6000 },
      { code: "3000", name: "Equity", type: "equity", debit: 0, credit: 6000 },
      { code: "4000", name: "Sales", type: "income", debit: 0, credit: 10000 },
      { code: "2100", name: "Tax", type: "liability", debit: 0, credit: 1800 },
      { code: "5000", name: "Cost", type: "expense", debit: 6000, credit: 0 },
      { code: "6000", name: "Expenses", type: "expense", debit: 2000, credit: 0 },
    ]);
    expect(result.profit).toBe(2000);
    expect(result.balanced).toBe(true);
  });
  it("detects unbalanced books", () => {
    expect(
      financialStatements([{ code: "1000", name: "Cash", type: "asset", debit: 100, credit: 0 }])
        .balanced,
    ).toBe(false);
  });
});
describe("Subscription restrictions", () => {
  it("blocks expired operations at the grace deadline", () => {
    expect(
      subscriptionAllowsOperations(
        "active",
        "active",
        "2026-01-01T00:00:00Z",
        3,
        Date.parse("2026-01-04T00:00:00Z"),
      ),
    ).toBe(false);
  });
  it("allows an enabled grace period before its deadline", () => {
    expect(
      subscriptionAllowsOperations(
        "active",
        "active",
        "2026-01-01T00:00:00Z",
        3,
        Date.parse("2026-01-03T00:00:00Z"),
      ),
    ).toBe(true);
  });
  it("blocks suspended business operations regardless of expiry", () => {
    expect(
      subscriptionAllowsOperations(
        "active",
        "suspended",
        "2027-01-01T00:00:00Z",
        3,
        Date.parse("2026-01-01T00:00:00Z"),
      ),
    ).toBe(false);
  });
});
describe("Proof upload limits", () => {
  it("accepts supported PDF at 5MB", () => {
    expect(validateProofFile("application/pdf", 5 * 1024 * 1024)).toBe(true);
  });
  it("rejects files over 5MB", () => {
    expect(validateProofFile("image/png", 5 * 1024 * 1024 + 1)).toBe(false);
  });
  it("rejects executable uploads", () => {
    expect(validateProofFile("application/x-msdownload", 1000)).toBe(false);
  });
});
