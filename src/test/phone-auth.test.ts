import { describe, expect, it } from "vitest";
import { normalizeAccountPhone, passwordCredentials } from "@/lib/phone-auth";

describe("phone and password accounts", () => {
  it("uses a phone number and password instead of an email credential", () => {
    expect(passwordCredentials("+255 712 345 678", "example-password", "phone")).toEqual({
      phone: "+255712345678",
      password: "example-password",
    });
  });
  it("normalizes a Tanzanian local number consistently for signup and sign-in", () => {
    expect(normalizeAccountPhone("0712 345 678")).toBe("+255712345678");
  });
  it("rejects invalid numbers before requesting SMS", () => {
    expect(() => normalizeAccountPhone("123")).toThrow();
  });
  it("keeps existing email accounts able to sign in", () => {
    expect(passwordCredentials("existing@example.com", "example-password", "email")).toEqual({
      email: "existing@example.com",
      password: "example-password",
    });
  });
});
