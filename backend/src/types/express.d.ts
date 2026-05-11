declare global {
  namespace Express {
    interface User {
      userId: string;
      email: string;
      role: string;
      username?: string; //! ? is there because of legacy code in the interface.ts file | and maybe move this into interface.ts
    }
    interface Request {
      user: User;
    }
  }
}

export {};
