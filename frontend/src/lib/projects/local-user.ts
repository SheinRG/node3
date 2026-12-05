import type { SessionUser } from "@/lib/supabase/user";
import { LOCAL_USER_ID } from "./local-db";

/** The stand-in "user" for local demo mode (no Supabase). */
export const LOCAL_SESSION_USER: SessionUser = {
  id: LOCAL_USER_ID,
  email: null,
  isAnonymous: false,
  displayName: null,
  passwordPending: false,
  pendingEmail: null,
};
