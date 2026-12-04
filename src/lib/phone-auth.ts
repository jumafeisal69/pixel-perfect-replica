import { parsePhoneNumberFromString } from "libphonenumber-js";

export function normalizeAccountPhone(value: string): string {
  const phone = parsePhoneNumberFromString(value.trim(), "TZ");
  if (!phone?.isValid()) throw new Error("Enter a valid phone number, including its country code.");
  return phone.number;
}

export function passwordCredentials(
  identifier: string,
  password: string,
  method: "phone" | "email",
) {
  return method === "phone"
    ? { phone: normalizeAccountPhone(identifier), password }
    : { email: identifier.trim(), password };
}
