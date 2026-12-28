import { describe, expect, it } from "vitest";
import { FEE_PERCENT, clientPays, feeOn, freelancerGets } from "./fees";

// The money maths. If any of these change, every screen showing a price changes with them.
describe("fees", () => {
  it("is 5%", () => {
    expect(FEE_PERCENT).toBe(5);
  });

  it("works out the story's numbers", () => {
    expect(feeOn(300)).toBe("15.0000000");
    expect(clientPays(300)).toBe("315.0000000");
    expect(feeOn(900)).toBe("45.0000000");
    expect(clientPays(900)).toBe("945.0000000");
  });

  it("accepts the 7-decimal strings the API sends", () => {
    expect(feeOn("300.0000000")).toBe("15.0000000");
    expect(clientPays("450.0000000")).toBe("472.5000000");
  });

  it("rounds to whole hundredths of a Pi, never floating-point noise", () => {
    // 5% of 33.33 is 1.6665, which rounds to 1.67
    expect(feeOn(33.33)).toBe("1.6700000");
    expect(clientPays(33.33)).toBe("35.0000000");
    expect(clientPays(0.1 + 0.2)).toBe("0.3200000");
  });

  it("pays the freelancer the full agreed amount (current assumption: the client pays the fee)", () => {
    expect(freelancerGets(300)).toBe("300.0000000");
  });

  it("adds up per milestone the same as on the total", () => {
    const milestones = [300, 200, 400];
    const perMilestone = milestones.reduce((n, m) => n + Number(clientPays(m)), 0);
    expect(perMilestone.toFixed(7)).toBe(clientPays(900));
  });
});
