//import { supabase } from "../../index.js";
import type { Session, User } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!,
);

export const authService = {
  // register new user
  async register(email: string, pass: string, username: string): Promise<User> {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password: pass,
      email_confirm: true,
      user_metadata: { username },
      app_metadata: { role: "view" },
    });

    if (error) throw error;
    if (!data.user) throw new Error("user creation failed");
    console.log(data.user);
    return data.user;
  },

  // logout local --> only this session from jwt
  async logoutLocal(accessToken: string, refreshToken: string) {
    const supabase = createClient(
      //! into own function __________________________________________________________
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const { error: setSessionError } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (setSessionError) return setSessionError;

    const { error: signOutError } = await supabase.auth.signOut({
      scope: "local",
    });
    if (signOutError) return signOutError;

    return null;
    /*return await supabase.auth.admin.signOut(accessToken, "local");
    return await supabase.auth.signOut({ scope: "local" });*/
  },
  // logout gloabl --> all sessions
  async logoutGlobal(accessToken: string, refreshToken: string) {
    const supabase = createClient(
      //! into own function __________________________________________________________
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const { error: setSessionError } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (setSessionError) return setSessionError;

    const { error: signOutError } = await supabase.auth.signOut({
      scope: "global",
    });
    if (signOutError) return signOutError;

    return null;
    /*return await supabase.auth.admin.signOut(accessToken, "global");
    return await supabase.auth.signOut({ scope: "global" });*/
  },

  // authenticate/ login user
  async login(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: password,
    });

    if (error) throw error;
    if (!data.session) throw new Error("session creation failed");
    return data.session;
  },

  // refresh session
  async refresh(refreshToken: string): Promise<Session | null> {
    try {
      const { data, error } = await supabase.auth.refreshSession({
        refresh_token: refreshToken,
      });

      if (error || !data.session) {
        await supabase.auth.signOut();
        return null;
      }

      return data.session;
    } catch (error) {
      console.log(error);
      await supabase.auth.signOut();
      return null;
    }
  },
};
