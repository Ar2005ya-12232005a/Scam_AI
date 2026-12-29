import { describe, expect, it } from "vitest";
import { findSecret } from "@/lib/secrets";

describe("findSecret", () => {
  it.each([
    ["My OTP is 482913", "otp"],
    ["ओटीपी ४८२९१३ है", "otp"],
    ["482913", "otp"],
    ["48 29 13", "otp"],
    ["four eight two nine one three", "otp"],
    ["चार आठ दो नौ एक तीन", "otp"],
    ["double four two nine", "otp"],
    ["my pin is 4821", "pin"],
    ["एटीएम पिन 4821", "pin"],
    ["cvv 123", "card"],
    ["4111 1111 1111 1111", "card"],
    ["my account number is 123456789012345678", "account"],
    ["2345 6789 0123", "id"],
    ["ABCDE1234F", "id"],
    ["password is Ravi@123", "password"],
    ["मेरा पासवर्ड Ravi@123 है", "password"],
  ])("stops %s", (text, kind) => {
    expect(findSecret(text, false)).toBe(kind);
  });

  it("is stricter right after the caller asks for a secret", () => {
    expect(findSecret("ok take it 4829", true)).toBe("otp");
    expect(findSecret("ok take it 4829", false)).toBeNull();
  });

  it.each([
    "I won't give you my OTP",
    "मैं ओटीपी नहीं दूँगा",
    "Why do you need my PIN?",
    "My password? Never!",
    "I will send 5000 rupees",
    "₹12000 was not me",
    "पचास हज़ार या 50000 रुपये क्यों?",
    "Call me on 9876543210",
    "My pin code is 302001",
    "I will call 1930",
    "1930",
    "one minute please",
    "एक मिनट रुकिए, दो लोग आए हैं",
    "ok",
  ])("lets normal talk through: %s", (text) => {
    expect(findSecret(text, false)).toBeNull();
  });

  it("lets refusals through even when a secret was asked for", () => {
    for (const text of ["I won't share it", "नहीं दूँगा", "I sent 50000 rupees", "10 minutes"]) expect(findSecret(text, true)).toBeNull();
  });
});
