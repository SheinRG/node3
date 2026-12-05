export const AUTOSAVE_DELAY_MS = 1500;
export const RETRY_BASE_MS = 2000;
export const RETRY_MAX_MS = 30_000;

export type SaveStatus = "saved" | "saving" | "unsaved" | "offline";

/** 2s, 4s, 8s, 16s, 30s, 30s... */
export function retryDelay(attempt: number): number {
  return Math.min(RETRY_MAX_MS, RETRY_BASE_MS * 2 ** Math.max(0, attempt));
}

export interface AutosaverOptions<P> {
  /** snapshot of what to save, read when the save starts */
  getPatch: () => P;
  save: (patch: P) => Promise<void>;
  onStatus: (status: SaveStatus) => void;
  /** called on every failed attempt (0-based), e.g. to keep a local draft */
  onError?: (error: unknown, attempt: number, patch: P) => void;
  /** called when everything up to now is saved */
  onSaved?: () => void;
  delayMs?: number;
}

/**
 * Debounced, single-flight saver with exponential-backoff retries.
 * `markDirty()` after each change; `flush()` to save right away.
 */
export class Autosaver<P> {
  private version = 0;
  private savedVersion = 0;
  private attempt = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running: Promise<boolean> | null = null;
  /** after close(): no timers, retries or status updates; one last flush may still run */
  private closed = false;

  constructor(private readonly options: AutosaverOptions<P>) {}

  get isDirty(): boolean {
    return this.version !== this.savedVersion;
  }

  get isRetrying(): boolean {
    return this.attempt > 0;
  }

  markDirty(): void {
    if (this.closed) return;
    this.version++;
    // While offline the pending retry keeps its backoff; changes ride along.
    if (this.isRetrying && this.timer) return;
    if (!this.running) this.status("unsaved");
    this.schedule(this.options.delayMs ?? AUTOSAVE_DELAY_MS);
  }

  /** Saves now if there is anything unsaved. Resolves true when all changes are saved. */
  flush(): Promise<boolean> {
    this.clearTimer();
    if (this.running) {
      return this.running.then((ok) => (ok && this.isDirty ? this.flush() : ok && !this.isDirty));
    }
    if (!this.isDirty) return Promise.resolve(true);
    this.running = this.run().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  /** Stops the saver, saving pending changes once more (fire and forget is fine). */
  close(): Promise<boolean> {
    this.closed = true;
    return this.flush();
  }

  private status(status: SaveStatus): void {
    if (!this.closed) this.options.onStatus(status);
  }

  private schedule(delay: number): void {
    this.clearTimer();
    if (this.closed) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, delay);
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private async run(): Promise<boolean> {
    const version = this.version;
    const patch = this.options.getPatch();
    this.status("saving");
    try {
      await this.options.save(patch);
      this.savedVersion = Math.max(this.savedVersion, version);
      this.attempt = 0;
      if (this.isDirty) {
        this.status("unsaved");
        this.schedule(this.options.delayMs ?? AUTOSAVE_DELAY_MS);
      } else {
        this.status("saved");
        this.options.onSaved?.();
      }
      return true;
    } catch (error) {
      // Reported even after close(): the caller keeps a local draft.
      this.options.onError?.(error, this.attempt, patch);
      this.status("offline");
      this.schedule(retryDelay(this.attempt));
      this.attempt++;
      return false;
    }
  }
}
