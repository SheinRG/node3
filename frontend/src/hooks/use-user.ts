"use client";

import { useEffect, useState } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { sessionUserFromUser, type SessionUser } from "@/lib/supabase/user";

/**
 * Current user, seeded from the server (verified claims) and kept in sync with
 * client-side auth events (sign out, email linked, password set, token refresh).
 */
export function useUser(initialUser: SessionUser | null): SessionUser | null {
  const [user, setUser] = useState<SessionUser | null>(initialUser);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setUser(null);
        return;
      }
      // Don't call other Supabase methods in here (the docs warn of deadlocks).
      if (session?.user) setUser(sessionUserFromUser(session.user));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return user;
}
