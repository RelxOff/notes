import { supabase } from "../../index.js";

export async function getUsersService() {
  try {
    const users = await supabase
      .from("users")
      .select("*")
      .order("created_at", { ascending: false });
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

export async function changeUserRoleService(id: string, role: "edit" | "view") {
  //! create a outcome where it says nothing changed because same role selected
  try {
    const user = await supabase
      .from("users")
      .update({ role: role })
      .eq("id", id)
      .select()
      .single();
    if (user.error || !user.data)
      throw new Error(`changing user role failed: ${user.error}`);
    return { data: user.data, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error changing user role: " + error,
      status: 500,
    };
  }
}
