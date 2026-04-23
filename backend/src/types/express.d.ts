import type { UserPayload } from "../interfaces/interface";

declare global {
  namespace Express {
    interface Request {
      user: UserPayload;
    }
  }
}
