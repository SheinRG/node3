import { aiTimeout, HttpError } from "./http-error.js";

/**
 * Runs `task` with an AbortSignal that fires after `timeoutMs` (-> 504) or
 * when `cancel` fires (e.g. the browser closed the request), whichever is first.
 * Providers pass the signal to every fetch so slow AI calls are really stopped.
 */
export async function runWithTimeout<T>(
  timeoutMs: number,
  task: (signal: AbortSignal) => Promise<T>,
  cancel?: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  const timeoutError = aiTimeout();
  const timer = setTimeout(() => controller.abort(timeoutError), timeoutMs);
  const onCancel = () => controller.abort(cancel?.reason);
  cancel?.addEventListener("abort", onCancel, { once: true });

  try {
    return await task(controller.signal);
  } catch (error) {
    // Whatever the provider threw while aborting, report the timeout clearly.
    if (controller.signal.reason === timeoutError) throw timeoutError;
    throw error;
  } finally {
    clearTimeout(timer);
    cancel?.removeEventListener("abort", onCancel);
  }
}

/** An AbortSignal that fires if the client disconnects before we answer. */
export function signalOnClientClose(response: {
  on(event: "close", listener: () => void): unknown;
  writableFinished: boolean;
}): AbortSignal {
  const controller = new AbortController();
  response.on("close", () => {
    if (!response.writableFinished) {
      controller.abort(new HttpError(499, "internal_error", "Client closed the request"));
    }
  });
  return controller.signal;
}
