import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import routes from "./routes/routes";
import authRoutes from "./routes/authRoutes";
import editorRoutes from "./routes/editorRoutes";
import adminPanelRoutes from "./routes/adminPanelRoutes";
import publicRoutes from "./routes/publicRoutes";

//import * as dotenv from 'dotenv';
import { createClient } from "@supabase/supabase-js";
import cors from "cors";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import type { RateLimitedRequest } from "../src/interfaces/interface";

// idk if the component should be in another folder
// create supabase client function
//dotenv.config();
const getSupabase = () => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key || !secretKey) {
    throw new Error("enviroment variables are wrong/missing");
  }
  return createClient(url, secretKey as string);
};

// export so it can be used in other files
export const supabase = getSupabase();

// define app and port
const app: Application = express();
const PORT = process.env.SERVER_PORT;
app.use(
  cors({
    origin: "http://localhost:5173", // SvelteKit port
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposedHeaders: ["Retry-After", "RateLimit-Reset", "X-RateLimit-Reset"], // add headers for 429 status
  }),
);

//auth
app.use(cookieParser()); // this is so i can access req.cookie.token in backend

// so every user is seen as individuall users
app.set("trust proxy", 1);

app.use(express.text());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req: Request, res: Response) => {
  res.send("API is up and running! 🚀");
});

// global rate limiter so the user cant spam and 10 requests per minute is plenty
const globalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute 60 * 1000ms = 1 minute
  max: 15, // limit each IP to 15 requests per windowMs --> 1 minute
  message:
    "too many save requests, please wait a moment. STOP SPAMMING!!!!!!!!!!!!!!",
  standardHeaders: true,
  legacyHeaders: false,
  // ensures retry-after is in seconds and tells how many left
  handler: (req: Request, res: Response) => {
    // so i can above :Request and below the r.rateLimit has a different Interface
    const r = req as RateLimitedRequest;
    // get current time
    const now = Date.now();
    // get the time when the rate limit resets
    const resetTime = r.rateLimit.resetTime.getTime();
    if (resetTime) {
      // calculate how many seconds left
      const secondsLeft = Math.ceil((resetTime - now) / 1000);
      // set header with seconds left
      res.set("Retry-After", String(secondsLeft));
      return res
        .status(429)
        .send(`too many requests: reset in ${secondsLeft}s.`);
    }
    return res.status(429).send(`too many requests`);
  },
});

app.use(globalLimiter);

app.use("/auth", authRoutes);
app.use("/api", routes);
app.use("/editor-api", editorRoutes);
app.use("/admin", adminPanelRoutes);
app.use("/share", publicRoutes);

app.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
});
