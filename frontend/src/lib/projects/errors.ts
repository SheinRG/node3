export type ProjectErrorKind =
  | "network"
  | "auth"
  | "not_found"
  | "permission"
  | "setup"
  | "invalid"
  | "server"
  | "unknown";

const RETRYABLE: ReadonlySet<ProjectErrorKind> = new Set(["network", "server", "unknown"]);

/** Error with a message that is safe and friendly to show in the UI. */
export class ProjectError extends Error {
  readonly kind: ProjectErrorKind;
  readonly retryable: boolean;

  constructor(message: string, kind: ProjectErrorKind, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ProjectError";
    this.kind = kind;
    this.retryable = RETRYABLE.has(kind);
  }
}

export const PROJECT_MESSAGES = {
  network: "We couldn't reach the server. Check your connection and try again.",
  auth: "Your session has ended. Please sign in again.",
  notFound: "This project doesn't exist or has been deleted.",
  permission: "You don't have permission to change this project.",
  setupNotConfigured:
    "Supabase isn't configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
  setupTable: "The projects table isn't set up yet. Run the SQL migration in Supabase.",
  setupBucket: "Image storage isn't set up yet. Create the private 'project-images' bucket.",
  invalidData: "This project's saved data is in an unexpected format.",
  rejected: "Some project values were rejected by the database.",
  tooLarge: "This image is too large to upload.",
  rateLimited: "Too many requests. Wait a moment and try again.",
  server: "The server had a problem. Please try again in a moment.",
  unknown: "Something went wrong. Please try again.",
} as const;

interface ErrorFields {
  name: string;
  code: string;
  message: string;
  status: number | null;
}

function fieldsOf(error: unknown): ErrorFields {
  const e = (typeof error === "object" && error !== null ? error : {}) as Record<string, unknown>;
  const statusRaw = e.status ?? e.statusCode;
  const status = typeof statusRaw === "number" ? statusRaw : Number(statusRaw);
  return {
    name: typeof e.name === "string" ? e.name : "",
    code: typeof e.code === "string" ? e.code : "",
    message: typeof e.message === "string" ? e.message : "",
    status: Number.isFinite(status) && status > 0 ? status : null,
  };
}

const POSTGREST_CODES: Record<string, [string, ProjectErrorKind]> = {
  PGRST116: [PROJECT_MESSAGES.notFound, "not_found"],
  "22P02": [PROJECT_MESSAGES.notFound, "not_found"],
  "42501": [PROJECT_MESSAGES.permission, "permission"],
  PGRST301: [PROJECT_MESSAGES.auth, "auth"],
  PGRST302: [PROJECT_MESSAGES.auth, "auth"],
  PGRST303: [PROJECT_MESSAGES.auth, "auth"],
  "42P01": [PROJECT_MESSAGES.setupTable, "setup"],
  PGRST205: [PROJECT_MESSAGES.setupTable, "setup"],
  PGRST204: [PROJECT_MESSAGES.setupTable, "setup"],
  "23502": [PROJECT_MESSAGES.rejected, "invalid"],
  "23514": [PROJECT_MESSAGES.rejected, "invalid"],
};

/** Maps Supabase (PostgREST, Storage, Auth), zod and network errors to a ProjectError. */
export function toProjectError(error: unknown): ProjectError {
  if (error instanceof ProjectError) return error;
  const make = (message: string, kind: ProjectErrorKind) =>
    new ProjectError(message, kind, { cause: error });

  const { name, code, message, status } = fieldsOf(error);

  if (name === "SupabaseNotConfiguredError") return make(PROJECT_MESSAGES.setupNotConfigured, "setup");
  if (name === "ZodError") return make(PROJECT_MESSAGES.invalidData, "invalid");
  if (
    name === "AuthRetryableFetchError" ||
    /failed to fetch|fetch failed|networkerror|network request failed|load failed/i.test(message)
  ) {
    return make(PROJECT_MESSAGES.network, "network");
  }

  const known = POSTGREST_CODES[code];
  if (known) return make(known[0], known[1]);

  if (/bucket not found/i.test(message)) return make(PROJECT_MESSAGES.setupBucket, "setup");
  if (/row-level security|unauthorized|permission denied/i.test(message) || status === 403) {
    return make(PROJECT_MESSAGES.permission, "permission");
  }
  if (status === 401 || /jwt expired|invalid jwt|session/i.test(message)) {
    return make(PROJECT_MESSAGES.auth, "auth");
  }
  if (status === 404 || /object not found|not_found/i.test(message)) {
    return make(PROJECT_MESSAGES.notFound, "not_found");
  }
  if (status === 413 || /payload too large|maximum allowed size/i.test(message)) {
    return make(PROJECT_MESSAGES.tooLarge, "invalid");
  }
  if (status === 429) return make(PROJECT_MESSAGES.rateLimited, "server");
  if (status !== null && status >= 500) return make(PROJECT_MESSAGES.server, "server");

  return make(PROJECT_MESSAGES.unknown, "unknown");
}

/** Message for any thrown value, for toasts and inline errors. */
export function projectErrorMessage(error: unknown): string {
  return toProjectError(error).message;
}
