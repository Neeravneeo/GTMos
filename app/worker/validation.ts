import { z } from "zod";
export const linkedin = z
  .string()
  .max(500)
  .refine((v) => {
    if (!v) return true;
    try {
      const u = new URL(v);
      return (
        u.protocol === "https:" &&
        ["linkedin.com", "www.linkedin.com"].includes(u.hostname) &&
        u.pathname.startsWith("/in/") &&
        u.pathname.length > 4 &&
        !u.username &&
        !u.password
      );
    } catch {
      return false;
    }
  }, "Use an https://www.linkedin.com/in/ profile URL");
export const leadSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    company: z.string().trim().min(1).max(160),
    email: z.union([z.literal(""), z.email().max(254)]),
    linkedin,
  })
  .strict()
  .refine(
    (v) => !!(v.email || v.linkedin),
    "Enter an email or LinkedIn profile",
  );
export const draftSchema = z
  .object({
    enrollment_id: z.string().min(1).max(100).optional(),
    step_no: z.number().int().positive().max(1000).optional(),
    lead_id: z.string().min(1).max(100),
    sender: z.string().trim().min(1).max(254),
    channel: z.enum(["email", "linkedin"]),
    subject: z.string().trim().max(250),
    body: z.string().trim().min(1).max(10000),
    planned_at: z.iso.datetime(),
    timezone: z
      .string()
      .max(100)
      .refine((v) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: v });
          return true;
        } catch {
          return false;
        }
      }, "Use a valid IANA timezone"),
    local_time: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
    revision: z.number().int().positive().optional(),
  })
  .strict()
  .superRefine((v, c) => {
    if (!!v.enrollment_id !== !!v.step_no)
      c.addIssue({
        code: "custom",
        message: "Supply both enrollment ID and step number.",
      });
    if (v.channel === "email" && !z.email().safeParse(v.sender).success)
      c.addIssue({
        code: "custom",
        path: ["sender"],
        message: "Enter a sender email",
      });
    if (v.channel === "email" && !v.subject)
      c.addIssue({
        code: "custom",
        path: ["subject"],
        message: "Email needs a subject",
      });
    if (/\{\{.*?\}\}/s.test(v.body + v.subject))
      c.addIssue({
        code: "custom",
        path: ["body"],
        message: "Resolve template variables before saving",
      });
    const date = new Date(v.planned_at);
    if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now())
      c.addIssue({
        code: "custom",
        path: ["planned_at"],
        message: "Choose a future date and time",
      });
    if (Number.isFinite(date.getTime())) {
      try {
        const parts = new Intl.DateTimeFormat("sv-SE", {
          timeZone: v.timezone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
        })
          .format(date)
          .replace(" ", "T");
        if (parts !== v.local_time)
          c.addIssue({
            code: "custom",
            path: ["local_time"],
            message: "Local time does not match UTC time and timezone",
          });
      } catch {
        /* timezone issue already reported */
      }
    }
  });
export function demoAllowed(request: Request, flag: string) {
  const url = new URL(request.url);
  if (
    flag !== "true" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  )
    return false;
  // Wrangler simulates Cloudflare metadata locally, so cf.colo cannot distinguish
  // local from deployed requests. Authority is the actual URL host plus opt-in.
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return false;
  if (request.headers.get("Sec-Fetch-Site") === "cross-site") return false;
  return true;
}
