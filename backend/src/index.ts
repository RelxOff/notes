import express, {
  type Application,
  type Request,
  type Response,
} from "express";
/* import routes from "./routes/routes";
import authRoutes from "./routes/authRoutes";
import editorRoutes from "./routes/editorRoutes";
import adminPanelRoutes from "./routes/adminPanelRoutes";
import publicRoutes from "./routes/publicRoutes";
import supabaseAuthRoutes from "./routes/supabaseAuthRoutes"; */

//import * as dotenv from 'dotenv';
import { createClient } from "@supabase/supabase-js";
import cors from "cors";
import cookieParser from "cookie-parser";
/* import { rateLimit } from "express-rate-limit";
import type { RateLimitedRequest } from "../src/interfaces/interface"; */
import helmet from "helmet";
import mainRouter from "./routes/index.js";
import { globalErrorHandler } from "./middlewares/error.middleware.js";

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
  return createClient(url, secretKey);
};

// export so it can be used in other files
export const supabase = getSupabase();

// define app and port
const app: Application = express();
const PORT = process.env.SERVER_PORT;

//! check cors and helmet

// helmet blocks common HTTP headers
app.use(helmet()); //! change helmet vars
app.use(
  helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'"], // allow only own domain
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", "data:"], // allow local images
      connectSrc: ["'self'"], // browser ONLY talks to the backend
      upgradeInsecureRequests: [], // force HTTPS
    },
  }),
);
/*
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // Allow scripts/styles only from your own domain
        defaultSrc: ["'self'"],
        // Allow connections to your backend and Supabase
        connectSrc: ["'self'", "https://*.supabase.co"], 
        // Prevent your site from being put in an <iframe> (Anti-Clickjacking)
        frameAncestors: ["'none'"],
        // Only allow images from yourself and Supabase storage
        imgSrc: ["'self'", "data:", "https://*.supabase.co"],
        // Disable upgrade-insecure-requests if you are testing on localhost without SSL
        upgradeInsecureRequests: process.env.NODE_ENV === "production" ? [] : null,
      },
    },
    // Prevent browsers from guessing the MIME type (Prevents drive-by downloads)
    noSniff: true,
    // Hide "X-Powered-By: Express" so attackers don't know your stack
    hidePoweredBy: true,
  })
);
*/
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
// and it knows its behind https
app.set("trust proxy", 1);

app.use(express.text());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req: Request, res: Response) => {
  res.send("API is up and running! 🚀");
});

/*
// global rate limiter so the user cant spam and 10 requests per minute is plenty
const createLimiter = (max: number, windowSeconds: number, message: string) => {
  return rateLimit({
    windowMs: windowSeconds * 1000, // 1 minute 60 * 1000ms = 1 minute
    max: max, // limit each IP to x amount of requests per windowMs --> 1 minute
    // message: "too many save requests, please wait a moment. STOP SPAMMING!!!!!!!!!!!!!!",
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
        return res.status(429).send(`${message}: reset in ${secondsLeft}s.`);
      }
      return res.status(429).send(`too many requests: ${message}`);
    },
  });
};

const publicLimiter = createLimiter(100, 60, "zu viele Aufrufe"); // 100 requests per 1 min
const apiLimiter = createLimiter(30, 60, "zu viele Speichervorgänge"); // 30 requests per 1 min
const authLimiter = createLimiter(5, 60 * 15, "zu viele Login-Versuche"); // 5 requests per 15 min

app.use("/share", publicLimiter, publicRoutes);
app.use("/api", apiLimiter, routes);
app.use("/editor-api", apiLimiter, editorRoutes);
app.use("/auth", authLimiter, authRoutes);
app.use("/admin", authLimiter, adminPanelRoutes);

app.use("/supabase-auth", supabaseAuthRoutes);

import testRouter from "./routes/test.route";
app.use("/test", testRouter); */
app.use("/", mainRouter);

app.all("{/*path}", (req, _res, next) => {
  const err = new Error(
    `the route ${req.originalUrl} does not exist on this server`,
  );
  Object.defineProperty(err, "statusCode", { value: 404, writable: true });
  next(err);
});

app.use(globalErrorHandler);

app.listen(PORT, () => {
  console.log(`server is listening on port ${PORT}`);
});
