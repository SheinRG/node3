// Typed values that middleware stores on `res.locals`.
declare global {
  namespace Express {
    interface Locals {
      /** Supabase user id (JWT `sub`), set by the auth middleware. */
      userId?: string;
    }
  }
}

export {};
