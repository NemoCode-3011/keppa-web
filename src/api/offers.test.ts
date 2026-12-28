import { beforeEach, describe, expect, it } from "vitest";
import { db, forgetCache, resetDemo, setCurrentUser } from "./mock/db";
import { answerOfferInMock, counterOfferInMock, sendOfferInMock } from "./hiring";

// Offers and counter-offers: whoever didn't send the latest version answers it.
// The backend must enforce the same rules (see the backend doc).
const as = (username: string) => setCurrentUser(username);
const bakery = () => db().offers.find((o) => o.id === "of-bakery")!;

// Tunde's counter: the same plan with 50 Pi more on the last milestone
function counterTerms() {
  const v1 = bakery().versions[0].milestones;
  return {
    milestones: v1.map((m, i) => (i === 2 ? { ...m, amount: (Number(m.amount) + 50).toFixed(7) } : m)),
    note: "The menu needs a second page.",
  };
}

describe("offers", () => {
  beforeEach(() => {
    localStorage.clear();
    forgetCache();
    resetDemo();
  });

  it("doesn't let you answer or counter your own offer", () => {
    as("ada");
    expect(() => answerOfferInMock("of-bakery", "accept")).toThrow();
    expect(() => answerOfferInMock("of-bakery", "decline")).toThrow();
    expect(() => counterOfferInMock("of-bakery", counterTerms())).toThrow();
  });

  it("doesn't let anyone outside the offer answer it", () => {
    as("kola");
    expect(() => answerOfferInMock("of-bakery", "accept")).toThrow();
  });

  it("passes the turn back and forth with each counter-offer", () => {
    as("tunde");
    const offer = counterOfferInMock("of-bakery", counterTerms());
    expect(offer.total).toBe("950.0000000");
    expect(offer.latestBy).toBe("tunde");
    // Only the last milestone changed, and the history keeps both versions, newest first
    expect(offer.versions.map((v) => v.number)).toEqual([2, 1]);
    expect(offer.versions[0].changed).toEqual([false, false, true]);
    // Now it's Ada's turn, not Tunde's
    expect(() => answerOfferInMock("of-bakery", "accept")).toThrow();
  });

  it("turns the accepted version into the contract", () => {
    as("tunde");
    counterOfferInMock("of-bakery", counterTerms());
    as("ada");
    const offer = answerOfferInMock("of-bakery", "accept");
    const contract = db().contracts.find((c) => c.id === offer.contractId)!;
    expect(contract.stages.map((s) => s.amount)).toEqual(["300.0000000", "200.0000000", "450.0000000"]);
    expect(contract.stages.every((s) => s.deliverables)).toBe(true);
    expect(contract.stages[0].status).toBe("awaiting_payment");
    expect(db().posts.find((p) => p.id === "job-bakery")?.status).toBe("hired");
  });

  it("can't be answered twice", () => {
    as("tunde");
    answerOfferInMock("of-bakery", "decline");
    expect(() => answerOfferInMock("of-bakery", "accept")).toThrow();
    // Declining puts the proposal back, so the client can send a new offer
    expect(db().proposals.find((p) => p.id === "pr-bakery")?.status).toBe("pending");
  });

  it("only lets the job's owner send an offer, once per proposal", () => {
    const terms = { milestones: [{ title: "Flyer", amount: "500.0000000", dueAt: new Date().toISOString(), deliverables: "Flyer" }], note: "" };
    as("kemi");
    expect(() => sendOfferInMock("pr-kola", terms)).toThrow();
    as("ada");
    expect(sendOfferInMock("pr-kola", terms).status).toBe("sent");
    expect(() => sendOfferInMock("pr-kola", terms)).toThrow();
  });

  it("closes everyone else's proposals when someone is hired", () => {
    const terms = { milestones: [{ title: "Flyer", amount: "500.0000000", dueAt: new Date().toISOString(), deliverables: "Flyer" }], note: "" };
    as("ada");
    const offer = sendOfferInMock("pr-kola", terms);
    as("kola");
    answerOfferInMock(offer.id, "accept");
    const others = db().proposals.filter((p) => p.jobId === "job-flyer" && p.freelancer !== "kola");
    expect(others.length).toBeGreaterThan(0);
    expect(others.every((p) => p.status === "closed")).toBe(true);
  });
});
