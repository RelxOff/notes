import { createError } from "../utils/customError.util.js";

export const UserService = {
  updateEmail: async (userId: string, email: string) => {
    const isEmailTaken = true;

    if (isEmailTaken) {
      throw createError(
        "this email is already registered to an account TESTING",
        409,
      );
    }

    return { id: userId, email: email };
  },
};
