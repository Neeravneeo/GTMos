import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/d1";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

const date = (name: string) =>
  integer(name, { mode: "timestamp_ms" }).notNull();
const user = sqliteTable("auth_users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull(),
  image: text("image"),
  createdAt: date("created_at"),
  updatedAt: date("updated_at"),
});
const session = sqliteTable("auth_sessions", {
  id: text("id").primaryKey(),
  token: text("token").notNull().unique(),
  expiresAt: date("expires_at"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: date("created_at"),
  updatedAt: date("updated_at"),
});

const account = sqliteTable("auth_accounts", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", {
    mode: "timestamp_ms",
  }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", {
    mode: "timestamp_ms",
  }),
  scope: text("scope"),
  password: text("password"),
  createdAt: date("created_at"),
  updatedAt: date("updated_at"),
});
const verification = sqliteTable("auth_verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: date("expires_at"),
  createdAt: date("created_at"),
  updatedAt: date("updated_at"),
});

export type SessionBindings = {
  DB: D1Database;
  BETTER_AUTH_URL?: string;
  BETTER_AUTH_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
};

export function sessionAuth(
  db: D1Database,
  baseURL: string,
  secret: string,
  google?: { clientId: string; clientSecret: string },
) {
  const schema = { user, session, account, verification };
  return betterAuth({
    baseURL,
    secret,
    socialProviders: google
      ? {
          google: {
            ...google,
            accessType: "online",
            includeGrantedScopes: false,
          },
        }
      : {},
    account: {
      updateAccountOnSignIn: false,
      accountLinking: { enabled: false },
      encryptOAuthTokens: true,
    },
    databaseHooks: {
      account: {
        create: {
          before: async (data) => ({
            data: {
              ...data,
              accessToken: null,
              refreshToken: null,
              idToken: null,
            },
          }),
        },
      },
    },
    database: drizzleAdapter(drizzle(db, { schema }), {
      provider: "sqlite",
      schema,
    }),
    session: { disableSessionRefresh: true, cookieCache: { enabled: false } },
    telemetry: { enabled: false },
  });
}

export async function resolveSession(request: Request, env: SessionBindings) {
  if (
    !env.BETTER_AUTH_URL ||
    !env.BETTER_AUTH_SECRET ||
    !request.headers.has("Cookie")
  )
    return null;
  const origin = new URL(request.url).origin;
  if (!origin.startsWith("https://") || origin !== env.BETTER_AUTH_URL)
    return null;
  const auth = sessionAuth(env.DB, origin, env.BETTER_AUTH_SECRET);
  const result = await auth.api.getSession({ headers: request.headers });
  return result?.user.emailVerified
    ? { id: result.user.id, name: result.user.name }
    : null;
}
