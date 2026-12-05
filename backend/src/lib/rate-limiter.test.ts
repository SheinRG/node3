import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limiter.js";

const HOUR = 60 * 60 * 1000;

function setup(limit = 3) {
  let time = 1_000_000;
  const limiter = createRateLimiter({ limit, windowMs: HOUR, now: () => time });
  return {
    limiter,
    advance: (ms: number) => {
      time += ms;
    },
  };
}

describe("createRateLimiter", () => {
  it("allows hits up to the limit and reports what is left", () => {
    const { limiter } = setup(3);
    expect(limiter.consume("u1")).toEqual({ allowed: true, remaining: 2 });
    expect(limiter.consume("u1")).toEqual({ allowed: true, remaining: 1 });
    expect(limiter.consume("u1")).toEqual({ allowed: true, remaining: 0 });
  });

  it("rejects the next hit with the seconds until the oldest hit expires", () => {
    const { limiter, advance } = setup(2);
    limiter.consume("u1");
    advance(10 * 60 * 1000);
    limiter.consume("u1");
    advance(5 * 60 * 1000);
    // Oldest hit was 15 minutes ago, so it frees up in 45 minutes.
    expect(limiter.consume("u1")).toEqual({ allowed: false, retryAfterSeconds: 45 * 60 });
  });

  it("slides: a slot frees up exactly when the oldest hit leaves the window", () => {
    const { limiter, advance } = setup(1);
    limiter.consume("u1");
    advance(HOUR - 1);
    expect(limiter.consume("u1").allowed).toBe(false);
    advance(1);
    expect(limiter.consume("u1")).toEqual({ allowed: true, remaining: 0 });
  });

  it("does not count rejected hits", () => {
    const { limiter, advance } = setup(1);
    limiter.consume("u1");
    advance(HOUR / 2);
    limiter.consume("u1"); // rejected
    advance(HOUR / 2);
    expect(limiter.consume("u1").allowed).toBe(true);
  });

  it("keeps separate budgets per key", () => {
    const { limiter } = setup(1);
    expect(limiter.consume("u1").allowed).toBe(true);
    expect(limiter.consume("u2").allowed).toBe(true);
    expect(limiter.consume("u1").allowed).toBe(false);
  });

  it("never asks to wait less than one second", () => {
    const { limiter, advance } = setup(1);
    limiter.consume("u1");
    advance(HOUR - 10);
    expect(limiter.consume("u1")).toEqual({ allowed: false, retryAfterSeconds: 1 });
  });

  it("stays correct when many keys trigger a sweep", () => {
    const { limiter, advance } = setup(1);
    for (let i = 0; i < 1100; i++) limiter.consume(`user-${i}`);
    advance(HOUR);
    expect(limiter.consume("user-5").allowed).toBe(true);
    expect(limiter.consume("user-5").allowed).toBe(false);
  });
});
