import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import routes from "./routes/routes";
import authRoutes from "./routes/authRoutes";
import editorRoutes from "./routes/editorRoutes";

//import * as dotenv from 'dotenv';
import { createClient } from "@supabase/supabase-js";
import cors from "cors";
import cookieParser from "cookie-parser";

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
  }),
);

app.use(express.text());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req: Request, res: Response) => {
  res.send("API is up and running! 🚀");
});

//auth
app.use(cookieParser()); // with this so i can access req.cookie.token in backend

app.use("/auth", authRoutes);
app.use("/api", routes);
app.use("/editor-api", editorRoutes);

app.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
});
