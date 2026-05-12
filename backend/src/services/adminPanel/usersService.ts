import { supabase } from "../../index.js";
import type { User } from "@supabase/supabase-js";

interface MappedUser {
  id: string;
  username: string;
  email: string | undefined;
  created_at: string;
  role: string;
}
//! put interface in interface file
//! differentiate between supabase client , anon and admin client pls

export const user = {
  async getAll() {
    try {
      const users = await supabase.auth.admin.listUsers();

      if (users.error || !users.data)
        throw new Error(`getting user data failed: ${users.error}`);

      const mappedUsers = users.data.users.map((user: User) => ({
        id: user.id,
        username: user.user_metadata?.username || "N/A", // From raw_user_meta_data
        email: user.email,
        created_at: user.created_at,
        role: user.app_metadata?.role || "view", // From raw_app_meta_data
      }));

      const sortedUsers = mappedUsers.sort((a: MappedUser, b: MappedUser) => {
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });

      return { data: sortedUsers, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "error getting users data: " + error,
        status: 500,
      };
    }
  },

  async delete(id: string) {
    try {
      const { data, error } = await supabase.auth.admin.deleteUser(id);

      if (error) throw new Error(`deleting user failed: ${error}`);
      return {
        data: `successfully deleted user: ${data} (${id})`,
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
  },

  async changeRole(id: string, role: "edit" | "view") {
    //! create a outcome where it says nothing changed because same role selected
    try {
      const {
        data: { user },
        error: fetchError,
      } = await supabase.auth.admin.getUserById(id);

      if (fetchError || !user) {
        return { data: null, error: "user not found", status: 404 };
      }

      const currentRole = user.app_metadata?.role;
      if (currentRole === "admin") {
        return {
          data: null,
          error: "admins cant take admin role away",
          status: 403,
        };
      }

      const updatedUser = await supabase.auth.admin.updateUserById(id, {
        app_metadata: { role: role },
      });

      if (updatedUser.error || !updatedUser.data)
        throw new Error(`changing user role failed: ${updatedUser.error}`);

      return { data: updatedUser.data, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "error changing user role: " + error,
        status: 500,
      };
    }
  },

  async isAdmin(id: string): Promise<boolean> {
    try {
      const user = await supabase.auth.admin.getUserById(id);

      if (user.error || !user.data)
        throw new Error(
          `cant get data to check if user is admin: ${user.error}`,
        );

      const role = user.data.user.app_metadata.role;

      if (user.data.user.id === id && role === "admin") return true;

      return false;
    } catch (error) {
      console.log(error);
      return false;
    }
  },
};
/*
export async function getUsersService() {
  try {
    const users = await supabase.auth.admin.listUsers();

    if (users.error || !users.data)
      throw new Error(`getting user data failed: ${users.error}`);

    const mappedUsers = users.data.users.map((user: User) => ({
      id: user.id,
      username: user.user_metadata?.username || "N/A", // From raw_user_meta_data
      email: user.email,
      created_at: user.created_at,
      role: user.app_metadata?.role || "view", // From raw_app_meta_data
    }));

    const sortedUsers = mappedUsers.sort((a: MappedUser, b: MappedUser) => {
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });

    return { data: sortedUsers, error: null, status: 200 };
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
    const { data, error } = await supabase.auth.admin.deleteUser(id);

    if (error) throw new Error(`deleting user failed: ${error}`);
    return {
      data: `successfully deleted user: ${data} (${id})`,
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
    const {
      data: { user },
      error: fetchError,
    } = await supabase.auth.admin.getUserById(id);

    if (fetchError || !user) {
      return { data: null, error: "user not found", status: 404 };
    }

    const currentRole = user.app_metadata?.role;
    if (currentRole === "admin") {
      return {
        data: null,
        error: "admins cant take admin role away",
        status: 403,
      };
    }

    const updatedUser = await supabase.auth.admin.updateUserById(id, {
      app_metadata: { role: role },
    });

    if (updatedUser.error || !updatedUser.data)
      throw new Error(`changing user role failed: ${updatedUser.error}`);

    return { data: updatedUser.data, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error changing user role: " + error,
      status: 500,
    };
  }
}

export async function isUserAdmin(id: string): Promise<boolean> {
  try {
    const user = await supabase.auth.admin.getUserById(id);

    if (user.error || !user.data)
      throw new Error(`cant get data to check if user is admin: ${user.error}`);

    const role = user.data.user.app_metadata.role;

    if (user.data.user.id === id && role === "admin") return true;

    return false;
  } catch (error) {
    console.log(error);
    return false;
  }
}
*/
