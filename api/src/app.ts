import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.ts";
import { authRateLimit } from "./lib/rate-limit.ts";
import router from "./routes/index.ts";

const app: Express = express();
const webURL = process.env.WEB_URL || "http://localhost:3000";

app.use(
  cors({
    origin: webURL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Better Auth handler must be mounted before express.json().
app.all("/api/auth/*splat", authRateLimit, toNodeHandler(auth));


// Parse URL-encoded bodies (e.g., HTML form submissions)
app.use(express.urlencoded({ extended: true }));

app.use(express.json());

app.use("/api/v1", router);

app.get("/", (req: Request, res: Response) => {
  res.send("Hello Railway buddy");
});

export default app;