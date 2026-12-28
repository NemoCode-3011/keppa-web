import { beforeEach, describe, expect, it, vi } from "vitest";
import { db, forgetCache, resetDemo, setCurrentUser } from "./mock/db";
import { answerOfferInMock } from "./hiring";
import { mockAction, toDetail } from "./jobs";

// Skip the pretend network wait
vi.mock("./mocks", () => ({ delay: () => Promise.resolve() }));

// A contract from fund to review. The money stays with Keppa until it's approved,
// and only the two people in the contract can do anything.
const as = (username: string) => setCurrentUser(username);
let id = "";
const contract = () => db().contracts.find((c) => c.id === id)!;
const stage = (n: number) => contract().stages[n - 1];

describe("contracts", () => {
  beforeEach(() => {
    localStorage.clear();
    forgetCache();
    resetDemo();
    // Start from the bakery offer, accepted as Ada sent it
    as("tunde");
    id = answerOfferInMock("of-bakery", "accept").contractId!;
  });

  it("only lets the two people in the contract see or act on it", async () => {
    as("kola");
    await expect(mockAction(id, 1, "fund")).rejects.toThrow();
    as("ada");
    expect(toDetail(contract(), "ada").role).toBe("client");
  });

  it("only allows the buttons that person is shown", async () => {
    as("tunde");
    await expect(mockAction(id, 1, "deliver", { note: "x" })).rejects.toThrow(); // not funded yet
    as("ada");
    await mockAction(id, 1, "fund");
    await expect(mockAction(id, 1, "approve")).rejects.toThrow(); // nothing sent yet
    as("tunde");
    await mockAction(id, 1, "deliver", { note: "Logo ideas" });
    await expect(mockAction(id, 1, "approve")).rejects.toThrow(); // can't approve your own work
  });

  it("stops the 3-day timer on a change request and restarts it with the fixed version", async () => {
    as("ada");
    await mockAction(id, 1, "fund");
    as("tunde");
    await mockAction(id, 1, "deliver", { note: "Logo ideas", link: "https://www.figma.com/file" });
    expect(stage(1).releaseAt).toBeTruthy();
    expect(stage(1).link).toBe("https://www.figma.com/file");

    as("ada");
    await mockAction(id, 1, "request_changes", { note: "Greener, please." });
    expect(stage(1).status).toBe("changes_requested");
    expect(stage(1).releaseAt).toBeUndefined();
    expect(stage(1).changeRound).toBe(1);
    // Either side can still escalate, and the client can still pay without waiting
    expect(toDetail(contract(), "ada").allowedActions).toEqual(["approve", "dispute"]);
    expect(toDetail(contract(), "tunde").allowedActions).toContain("dispute");

    as("tunde");
    await mockAction(id, 1, "deliver", { note: "Greener version" });
    expect(stage(1).status).toBe("delivered");
    expect(stage(1).releaseAt).toBeTruthy();
  });

  it("puts a dispute on a 7-day window with no automatic payment", async () => {
    as("ada");
    await mockAction(id, 1, "fund");
    as("tunde");
    await mockAction(id, 1, "deliver", { note: "Logo ideas" });
    as("ada");
    await mockAction(id, 1, "dispute", { reason: "not_agreed", note: "Wrong colours." });
    expect(stage(1).status).toBe("flagged");
    expect(stage(1).disputedBy).toBe("client");
    expect(stage(1).disputeReason).toBe("not_agreed");
    expect(stage(1).reviewAt).toBeTruthy();
    expect(stage(1).releaseAt).toBeUndefined();
  });

  it("pays each milestone in turn, then takes one review", async () => {
    for (const n of [1, 2, 3]) {
      as("ada");
      await mockAction(id, n, "fund");
      as("tunde");
      await mockAction(id, n, "deliver", { note: "Done" });
      as("ada");
      await mockAction(id, n, "approve");
      expect(stage(n).status).toBe("paid");
    }
    expect(contract().status).toBe("done");

    const before = db().users.tunde.reviews.length;
    await mockAction(id, 0, "review", { note: "Great work." });
    expect(db().users.tunde.reviews.length).toBe(before + 1);
    await expect(mockAction(id, 0, "review", { note: "Again" })).rejects.toThrow();
  });
});
