import { supabase } from "../../index.js";
import crypto from "crypto";

export async function createSharedLinksService(
  id: string,
  fileId: string,
  expiresAt: string | null,
) {
  try {
    const user = await supabase
      .from("users")
      .select("username, email")
      .eq("id", id)
      .single();
    if (user.error || !user.data) {
      return { data: null, error: "user not found in db", status: 404 };
    }

    const manualId = crypto.randomUUID();
    // 64 characters a-f 0-9
    const token = crypto.randomBytes(32).toString("hex");

    const sharedLink = await supabase
      .from("shared_links")
      .insert([
        {
          id: manualId,
          file_id: fileId,
          token: token,
          created_by_username: user.data.username,
          created_by_email: user.data.email,
          expires_at: expiresAt,
          created_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();

    if (sharedLink.error || !sharedLink.data) {
      console.log(sharedLink.error);
      return { data: null, error: "error create link", status: 500 };
    }
    return { data: sharedLink.data, error: null, status: sharedLink.status };
  } catch (error) {
    return {
      data: null,
      error: "error deleting MD folder: " + error,
      status: 500,
    };
  }
}
