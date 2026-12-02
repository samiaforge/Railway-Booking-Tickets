import { adminClient, jwtClient } from "better-auth/client/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000",
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    adminClient({
      roles: {
        admin: adminAc,
        operator: userAc,
        passenger: userAc,
      },
    }),
    jwtClient(),
  ],
});

export const { signIn, signUp, signOut, useSession } = authClient;
