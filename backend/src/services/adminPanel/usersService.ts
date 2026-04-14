import { supabase } from "../../index.js";

export async function getUsersService() {
  try {
    const users = await supabase.from("users").select("*").select();
    if (users.error || !users.data)
      throw new Error(`getting user data failed: ${users.error}`);
    return { data: users.data, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error getting users data: " + error,
      status: 500,
    };
  }
}

export async function deleteUserService(id: string) {
  try {
    const { error } = await supabase.from("users").delete().eq("id", id);
    if (error) throw new Error(`deleting user failed: ${error}`);
    return {
      data: `successfully deleted user: ${id}`,
      error: null,
      status: 200,
    };
  } catch (error) {
    return {
      data: null,
      error: "error deleting user: " + error,
      status: 500,
    };
  }
}
