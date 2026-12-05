import { sessionAuth, type SessionBindings } from "./session";
import { Hono } from "hono";
import { demoAllowed } from "./validation";

type Identity = { id: string; name: string };
type Role = "owner" | "admin" | "manager" | "member" | "viewer";
type Workspace = { id: string; name: string; role: Role };
export type AppEnv = {
  Bindings: SessionBindings & { LOCAL_DEMO: string; ASSETS: Fetcher };
  Variables: { workspaceId: string; identity: Identity | null };
};

// A server-side adapter must validate the session before returning an identity.
type ResolveIdentity = (
  request: Request,
  bindings: AppEnv["Bindings"],
) => Promise<Identity | null>;

const demoWorkspace = { id: "local-demo", name: "Local demo workspace" };

export function withIdentity(
  routes: Hono<AppEnv>,
  resolveIdentity?: ResolveIdentity,
) {
  const app = new Hono<AppEnv>();
  app.on(
    ["POST", "GET"],
    ["/api/auth/google", "/api/auth/callback/google", "/api/auth/sign-out"],
    async (c) => {
      const callback = c.req.path === "/api/auth/callback/google";
      if (c.req.method !== (callback ? "GET" : "POST"))
        return c.body(null, 405);
      const {
        DB,
        BETTER_AUTH_URL,
        BETTER_AUTH_SECRET,
        GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET,
      } = c.env;
      const origin = new URL(c.req.url).origin;
      if (
        !origin.startsWith("https://") ||
        origin !== BETTER_AUTH_URL ||
        !BETTER_AUTH_SECRET ||
        !GOOGLE_CLIENT_ID ||
        !GOOGLE_CLIENT_SECRET
      )
        return c.json(
          {
            code: "AUTH_UNAVAILABLE",
            message: "Google sign-in is unavailable.",
          },
          503,
        );
      if (!callback && c.req.header("Origin") !== origin)
        return c.json(
          { code: "FORBIDDEN", message: "A same-origin request is required." },
          403,
        );
      const auth = sessionAuth(DB, origin, BETTER_AUTH_SECRET, {
        clientId: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
      });
      if (c.req.path === "/api/auth/google") {
        return auth.api.signInSocial({
          headers: c.req.raw.headers,
          body: {
            provider: "google",
            callbackURL: origin + "/",
            disableRedirect: true,
          },
          asResponse: true,
        });
      }
      return auth.handler(c.req.raw);
    },
  );
  app.use("/api/*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    const demo = demoAllowed(c.req.raw, c.env.LOCAL_DEMO);
    const identity = demo ? null : await resolveIdentity?.(c.req.raw, c.env);
    if (!demo && !identity)
      return c.json(
        { code: "UNAUTHORIZED", message: "Sign in to continue." },
        401,
      );

    if (c.req.method === "GET" && c.req.path === "/api/session") {
      if (!identity)
        return c.json({
          workspace: demoWorkspace,
          actor: "Local demo owner",
          mode: "local-demo",
          sender: "owner@example.com",
        });
      const { results: workspaces } = await c.env.DB.prepare(
        "SELECT w.id, w.name, m.role FROM memberships m JOIN workspaces w ON w.id=m.workspace_id WHERE m.user_id=? AND m.status='active' AND w.id<>? ORDER BY w.id",
      )
        .bind(identity.id, demoWorkspace.id)
        .all<Workspace>();
      return c.json({ mode: "authenticated", user: identity, workspaces });
    }

    c.set("identity", identity ?? null);
    await next();
  });
  app.use("/api/workspaces/:workspace/*", async (c, next) => {
    const id = c.req.param("workspace");
    const identity = c.var.identity;
    if (identity) {
      const membership =
        id === demoWorkspace.id
          ? null
          : await c.env.DB.prepare(
              "SELECT role FROM memberships WHERE workspace_id=? AND user_id=? AND status='active'",
            )
              .bind(id, identity.id)
              .first<{ role: Role }>();
      if (!membership)
        return c.json(
          { code: "FORBIDDEN", message: "Workspace access is required." },
          403,
        );
      const read = c.req.method === "GET" || c.req.method === "HEAD";
      if (
        !read &&
        (membership.role === "viewer" ||
          c.req.header("Origin") !== new URL(c.req.url).origin)
      )
        return c.json(
          {
            code: "FORBIDDEN",
            message: "This action is unavailable for this session.",
          },
          403,
        );
      c.set("workspaceId", id);
    } else {
      if (id !== demoWorkspace.id)
        return c.json(
          { code: "NOT_FOUND", message: "Workspace not found." },
          404,
        );
      c.set("workspaceId", demoWorkspace.id);
    }
    await next();
  });
  return app.route("/", routes);
}
