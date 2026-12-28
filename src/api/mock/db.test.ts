import { beforeEach, describe, expect, it } from "vitest";
import { DB_KEY, currentUser, db, forgetCache, proposalCount, resetDemo, save, setCurrentUser } from "./db";

// The shared demo store: one copy for every tab, saved in the browser
describe("demo store", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    forgetCache();
  });

  it("starts with the bakery story and both demo accounts", () => {
    const data = db();
    expect(data.users.ada.type).toBe("client");
    expect(data.users.tunde.type).toBe("freelancer");
    expect(data.offers.find((o) => o.id === "of-bakery")?.versions[0].by).toBe("ada");
  });

  it("keeps changes after a reload, so two tabs see the same thing", () => {
    db().posts[0].title = "Changed in another tab";
    save();
    forgetCache();
    expect(db().posts[0].title).toBe("Changed in another tab");
  });

  it("replaces saved data from an older version of the app", () => {
    localStorage.setItem(DB_KEY, JSON.stringify({ ...db(), version: 1, posts: [] }));
    forgetCache();
    expect(db().posts.length).toBeGreaterThan(0);
  });

  it("starts fresh if the saved data is broken", () => {
    localStorage.setItem(DB_KEY, "{not json");
    forgetCache();
    expect(db().users.ada).toBeDefined();
  });

  it("goes back to the starting story on reset", () => {
    db().posts.length = 0;
    save();
    resetDemo();
    forgetCache();
    expect(db().posts.length).toBeGreaterThan(0);
  });

  it("remembers which account each tab is signed in as", () => {
    setCurrentUser("ada");
    expect(currentUser()).toBe("ada");
    setCurrentUser(null);
    expect(currentUser()).toBeNull();
  });

  it("counts proposals the same way everywhere, leaving out declined ones", () => {
    const flyer = db().proposals.filter((p) => p.jobId === "job-flyer");
    expect(proposalCount("job-flyer")).toBe(flyer.length);
    flyer[0].status = "declined";
    expect(proposalCount("job-flyer")).toBe(flyer.length - 1);
  });
});
