import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import {
  addOAuthServerContext,
  createAuthMiddleware,
  getOAuthState,
  APIError,
} from "better-auth/api";
import { db } from "@/db";
import * as schema from "@/db/schema";
import {
  authorizeGoogle,
  isOwner,
  ownerExists,
  validSetupToken,
} from "@/lib/owner-policy";

const required = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
};

export { isOwner, ownerExists };

export const auth = betterAuth({
  plugins: [nextCookies()],
  database: drizzleAdapter(db, { provider: "pg", schema }),
  secret: required("BETTER_AUTH_SECRET"),
  baseURL: required("BETTER_AUTH_URL"),
  emailAndPassword: { enabled: false },
  socialProviders: {
    google: {
      clientId: required("GOOGLE_CLIENT_ID"),
      clientSecret: required("GOOGLE_CLIENT_SECRET"),
    },
  },
  account: { accountLinking: { enabled: false } },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-in/social") {
        if (ctx.body?.provider !== "google") throw new APIError("FORBIDDEN");
        const setup = ctx.headers?.get("x-schole-setup-token");
        if (setup) {
          if (!validSetupToken(setup) || (await ownerExists()))
            throw new APIError("FORBIDDEN");
          await addOAuthServerContext({ setup: true });
        } else if (!(await ownerExists())) {
          throw new APIError("FORBIDDEN");
        }
      }
    }),
  },
  user: {
    validateUserInfo: async ({ source }) => {
      if (source.method !== "oauth" || source.oauth?.providerId !== "google")
        return { error: "forbidden" };
      const profile = source.oauth.profile as { sub?: string } | undefined;
      const googleId = profile?.sub;
      if (!googleId) return { error: "forbidden" };
      const state = await getOAuthState();
      return (await authorizeGoogle(
        googleId,
        state?.serverContext?.setup === true,
      ))
        ? undefined
        : { error: "forbidden" };
    },
  },
});
