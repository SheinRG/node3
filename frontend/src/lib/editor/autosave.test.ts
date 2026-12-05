import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Autosaver, retryDelay, type SaveStatus } from "./autosave";
import { clearDraft, draftKey, isDraftNewer, readDraft, writeDraft } from "./draft";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

describe("retryDelay", () => {
  it("backs off exponentially from 2s to a 30s cap", () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(retryDelay)).toEqual([2000, 4000, 8000, 16000, 30000, 30000, 30000]);
  });
});

describe("Autosaver", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setup(save: (patch: number) => Promise<void>) {
    const statuses: SaveStatus[] = [];
    let value = 0;
    const errors: number[] = [];
    const saver = new Autosaver<number>({
      getPatch: () => value,
      save,
      onStatus: (s) => statuses.push(s),
      onError: (_e, attempt) => errors.push(attempt),
    });
    return { saver, statuses, errors, change: (v: number) => ((value = v), saver.markDirty()) };
  }

  it("debounces changes into one save", async () => {
    const save = vi.fn(async () => {});
    const { change, statuses } = setup(save);
    change(1);
    await vi.advanceTimersByTimeAsync(1000);
    change(2);
    await vi.advanceTimersByTimeAsync(1499);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(save).toHaveBeenCalledExactlyOnceWith(2);
    expect(statuses.at(-1)).toBe("saved");
  });

  it("flush saves immediately and resolves true", async () => {
    const save = vi.fn(async () => {});
    const { saver, change } = setup(save);
    change(5);
    await expect(saver.flush()).resolves.toBe(true);
    expect(save).toHaveBeenCalledWith(5);
    await expect(saver.flush()).resolves.toBe(true);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("goes offline on failure and retries with backoff", async () => {
    let fail = 2;
    const save = vi.fn(async () => {
      if (fail-- > 0) throw new Error("offline");
    });
    const { saver, change, statuses, errors } = setup(save);
    change(1);
    await expect(saver.flush()).resolves.toBe(false);
    expect(statuses.at(-1)).toBe("offline");
    await vi.advanceTimersByTimeAsync(2000);
    expect(save).toHaveBeenCalledTimes(2);
    // edits while offline do not cut the backoff short
    change(2);
    await vi.advanceTimersByTimeAsync(3999);
    expect(save).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(save).toHaveBeenLastCalledWith(2);
    expect(errors).toEqual([0, 1]);
    expect(statuses.at(-1)).toBe("saved");
  });

  it("saves again when changes land during a save", async () => {
    let release: () => void = () => {};
    const save = vi.fn(() => new Promise<void>((resolve) => (release = resolve)));
    const { saver, change, statuses } = setup(save);
    change(1);
    const first = saver.flush();
    change(2);
    release();
    await first;
    expect(statuses.at(-1)).toBe("unsaved");
    await vi.advanceTimersByTimeAsync(1500);
    release();
    await vi.runAllTimersAsync();
    expect(save).toHaveBeenLastCalledWith(2);
    expect(saver.isDirty).toBe(false);
  });
});

describe("drafts", () => {
  it("writes, validates, reads and clears a draft", () => {
    const storage = memoryStorage();
    expect(writeDraft("p1", { name: "Villa" }, 1000, storage)).toBe(true);
    expect(readDraft("p1", storage)).toEqual({ savedAt: 1000, patch: { name: "Villa" } });
    storage.setItem(draftKey("p2"), JSON.stringify({ savedAt: 1, patch: { status: "bogus" } }));
    expect(readDraft("p2", storage)).toBeNull();
    storage.setItem(draftKey("p3"), "{not json");
    expect(readDraft("p3", storage)).toBeNull();
    clearDraft("p1", storage);
    expect(readDraft("p1", storage)).toBeNull();
  });

  it("survives unavailable storage", () => {
    const throwing = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    };
    expect(writeDraft("p", {}, 1, throwing)).toBe(false);
    expect(readDraft("p", throwing)).toBeNull();
    expect(() => clearDraft("p", throwing)).not.toThrow();
    expect(readDraft("p", null)).toBeNull();
  });

  it("restores only drafts newer than the server copy", () => {
    const draft = { savedAt: Date.parse("2026-01-02T00:00:00Z"), patch: {} };
    expect(isDraftNewer(draft, "2026-01-01T00:00:00Z")).toBe(true);
    expect(isDraftNewer(draft, "2026-01-03T00:00:00Z")).toBe(false);
  });
});
