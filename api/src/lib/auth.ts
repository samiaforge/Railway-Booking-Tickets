import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin, jwt } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { db } from "../config/db.ts";

const webURL = process.env.WEB_URL || "http://localhost:3000";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
const hasGoogleOAuth =
  !!googleClientId &&
  !!googleClientSecret &&
  !googleClientId.startsWith("replace-with-") &&
  !googleClientSecret.startsWith("replace-with-");

export const auth = betterAuth({
  database: mongodbAdapter(db),
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",
  basePath: "/api/auth",
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [webURL],
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: hasGoogleOAuth
    ? {
        google: {
          clientId: googleClientId,
          clientSecret: googleClientSecret,
        },
      }
    : undefined,
  plugins: [
    admin({
      defaultRole: "passenger",
      roles: {
        admin: adminAc,
        operator: userAc,
        passenger: userAc,
      },
    }),
    jwt(),
  ],
});
