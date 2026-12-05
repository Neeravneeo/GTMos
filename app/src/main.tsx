import React, { useEffect, useLayoutEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
type Lead = {
  id: string;
  name: string;
  company: string;
  email: string;
  linkedin: string;
};
type Message = {
  id: string;
  lead_id: string;
  sender: string;
  recipient: string;
  channel: "email" | "linkedin";
  subject: string;
  body: string;
  planned_at: string;
  timezone: string;
  local_time: string;
  revision: number;
  approved_revision: number | null;
  name?: string;
  company?: string;
};
type Activity = {
  id: number;
  action: string;
  revision: number;
  created_at: string;
  actor: string;
};
const base = "/api/workspaces/local-demo";
async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await response.json()) as T & { message?: string };
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}
function displayTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
function initialTime() {
  const d = new Date(Date.now() + 86400000);
  d.setSeconds(0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function App() {
  const [editorEpoch, setEditorEpoch] = useState(0);
  const unsaved = useRef(false);
  const nextFocus = useRef<string | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const leadName = useRef<HTMLInputElement>(null);
  const leadEmail = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    if (!nextFocus.current) return;
    document.getElementById(nextFocus.current)?.focus();
    nextFocus.current = null;
  });
  function discard() {
    if (unsaved.current && !window.confirm("Discard unsaved message changes?"))
      return false;
    unsaved.current = false;
    return true;
  }
  useEffect(() => {
    const prevent = (e: BeforeUnloadEvent) => {
      if (unsaved.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, []);
  const [page, setPage] = useState("Overview"),
    [menu, setMenu] = useState(false),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]),
    [messages, setMessages] = useState<Message[]>([]),
    [activity, setActivity] = useState<Activity[]>([]),
    [selected, setSelected] = useState<Message | null>(null),
    [draftLead, setDraftLead] = useState("");
  const [connections, setConnections] = useState<
    Record<string, { connected: boolean; reason: string }>
  >({});
  async function refresh() {
    const [l, m, a, c] = await Promise.all([
      api<Lead[]>(base + "/leads"),
      api<Message[]>(base + "/messages"),
      api<Activity[]>(base + "/activity"),
      api<Record<string, { connected: boolean; reason: string }>>(
        base + "/connections",
      ),
    ]);
    setLeads(l);
    setMessages(m);
    setActivity(a);
    setConnections(c);
  }
  useEffect(() => {
    api("/api/session")
      .then(refresh)
      .then(() => setReady(true))
      .catch((e) => setError(e.message));
  }, []);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function showPage(next: string, focusId: string) {
    nextFocus.current = focusId;
    setPage(next);
    setMenu(false);
    setError("");
    setNotice("");
  }
  function navigate(next: string) {
    if (next === page && !menu) return;
    if (next !== page && !discard()) return;
    showPage(next, "page-title");
  }
  function openDraft(message: Message | null, leadId: string) {
    if (!discard()) return;
    setEditorEpoch((value) => value + 1);
    setSelected(message);
    setDraftLead(leadId);
    showPage("Review", "draft-title");
  }
  function edit(m: Message) {
    openDraft(m, m.lead_id);
  }
  const approved = messages.filter((m) => m.approved_revision === m.revision),
    pending = messages.filter((m) => m.approved_revision !== m.revision);
  return (
    <div className="shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <aside
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !menu) return;
          setMenu(false);
          menuButton.current?.focus();
        }}
      >
        <div className="brand">
          GTM<span>OS</span>
          <small>WORKSPACE / 001</small>
        </div>
        <button
          className="menu-toggle"
          ref={menuButton}
          aria-expanded={menu}
          aria-controls="main-navigation"
          onClick={() => setMenu(!menu)}
        >
          Navigation {menu ? "−" : "+"}
        </button>
        <nav
          id="main-navigation"
          aria-label="Main navigation"
          className={menu ? "open" : ""}
        >
          {["Overview", "Leads", "Review", "Schedule", "Connections"].map(
            (item, i) => (
              <button
                key={item}
                aria-current={page === item ? "page" : undefined}
                onClick={() => navigate(item)}
              >
                <span className="nav-number">0{i + 1}</span>
                {item}
                {item === "Review" && pending.length > 0 && (
                  <span className="count">{pending.length}</span>
                )}
              </button>
            ),
          )}
        </nav>
        <div className="sidebar-note">
          <span className="eyebrow">LOCAL PROTOTYPE</span>
          <p>
            A deliberate space
            <br />
            for your next conversation.
          </p>
          <small>No messages can be sent.</small>
        </div>
      </aside>
      <div className="workspace">
        <header>
          <span>Local demo workspace</span>
          <span className="badge">Local demo owner</span>
        </header>
        <main id="main" tabIndex={-1}>
          <div className="demo-note">
            LOCAL DEMO · Synthetic workspace identity · User-entered records
            stay in local D1 · No live providers
          </div>
          <div className="page-heading">
            <div>
              <p className="eyebrow">YOUR OUTREACH, CONSIDERED</p>
              <h1 id="page-title" tabIndex={-1}>
                {page === "Overview"
                  ? "Make the next move."
                  : page === "Review"
                    ? "Review every detail."
                    : page === "Schedule"
                      ? "Planned, never sent."
                      : page === "Connections"
                        ? "Connection readiness."
                        : "People before pipeline."}
              </h1>
            </div>
            <span className="edition">
              {String(
                [
                  "Overview",
                  "Leads",
                  "Review",
                  "Schedule",
                  "Connections",
                ].indexOf(page) + 1,
              ).padStart(2, "0")}{" "}
              / 05
            </span>
          </div>
          {error && (
            <div role="alert" className="alert">
              <strong>Action needed</strong>
              <p>{error}</p>
              <button
                onClick={() =>
                  run(async () => {
                    await refresh();
                    setReady(true);
                    setSelected(null);
                    setNotice(
                      "Latest workspace loaded. Reopen the draft to review.",
                    );
                  })
                }
              >
                Reload latest workspace
              </button>
            </div>
          )}
          {notice && (
            <p role="status" className="notice">
              {notice}
            </p>
          )}
          {!ready ? (
            <p role="status">
              {error
                ? "Workspace unavailable. Enable local demo and apply the database migration."
                : "Loading local workspace…"}
            </p>
          ) : (
            <>
              {page === "Overview" && (
                <>
                  <div className="overview-grid">
                    <section className="panel attention">
                      <p className="eyebrow">01 / REQUIRES YOUR ATTENTION</p>
                      <h2>
                        {pending.length
                          ? `${pending.length} draft${pending.length === 1 ? "" : "s"} ready for your review`
                          : "Good outreach starts with a person."}
                      </h2>
                      <p className="muted">
                        {pending.length
                          ? "Read the final message, confirm the recipient and choose a future time. Approval never sends a message."
                          : "Add a lead, write a thoughtful message, then review the exact content before approving."}
                      </p>
                      <button
                        className="primary"
                        onClick={() =>
                          navigate(pending.length ? "Review" : "Leads")
                        }
                      >
                        {pending.length
                          ? "Review drafts →"
                          : "Add your first lead →"}
                      </button>
                    </section>
                    <section className="panel">
                      <p className="eyebrow">WORKSPACE READINESS</p>
                      <h2>Manual work is available.</h2>
                      <div className="readiness-row">
                        <span>Local storage</span>
                        <span>Ready</span>
                      </div>
                      <div className="readiness-row">
                        <span>Gmail</span>
                        <span>Not connected</span>
                      </div>
                      <div className="readiness-row">
                        <span>AI drafting</span>
                        <span>Not configured</span>
                      </div>
                      <button
                        className="text-button"
                        onClick={() => navigate("Connections")}
                      >
                        View setup requirements ↗
                      </button>
                    </section>
                  </div>
                  <section className="section">
                    <div className="section-heading">
                      <h2>On your desk</h2>
                      <span className="muted">Actual local records</span>
                    </div>
                    <div className="stat-line">
                      <div>
                        <strong>{leads.length}</strong>
                        <span>Leads</span>
                      </div>
                      <div>
                        <strong>{pending.length}</strong>
                        <span>Awaiting approval</span>
                      </div>
                      <div>
                        <strong>{approved.length}</strong>
                        <span>In non-sending schedule</span>
                      </div>
                    </div>
                    {pending.slice(0, 3).map((m) => (
                      <button
                        className="record"
                        key={m.id}
                        onClick={() => edit(m)}
                      >
                        <span>
                          <strong>{m.name}</strong>
                          <small>
                            {m.company} · {m.channel}
                          </small>
                        </span>
                        <span>{m.subject || "LinkedIn message"}</span>
                        <span>Review →</span>
                      </button>
                    ))}
                  </section>
                  <section className="section">
                    <h2>Outcome measurement</h2>
                    <p className="muted">
                      Time saved, qualified replies and booked meetings are
                      unavailable. No baseline, provider events or measured
                      outcomes have been collected.
                    </p>
                  </section>
                </>
              )}
              {page === "Leads" && (
                <div className="two-column leads-layout">
                  <section>
                    <div className="section-heading">
                      <h2>Your leads</h2>
                      <div className="lead-actions">
                        <span className="badge">{leads.length} records</span>
                        <button onClick={() => leadName.current?.focus()}>
                          Add lead
                        </button>
                      </div>
                    </div>
                    {leads.length ? (
                      leads.map((l) => (
                        <article className="lead-record" key={l.id}>
                          <div className="avatar" aria-hidden="true">
                            {l.name.slice(0, 1).toUpperCase()}
                          </div>
                          <div>
                            <h3>{l.name}</h3>
                            <p>{l.company}</p>
                            <small>{l.email || l.linkedin}</small>
                            <div>
                              <button
                                id={`write-message-${l.id}`}
                                className="text-button"
                                aria-label={`Write message to ${l.name}`}
                                onClick={() => openDraft(null, l.id)}
                              >
                                Write message →
                              </button>
                            </div>
                          </div>
                        </article>
                      ))
                    ) : (
                      <div className="empty">
                        <h3>No leads yet.</h3>
                        <p>
                          Add someone you want to start a conversation with. An
                          email address or LinkedIn profile is required.
                        </p>
                      </div>
                    )}
                  </section>
                  <section className="panel">
                    <p className="eyebrow">A NEW CONVERSATION</p>
                    <h2>Add a lead</h2>
                    <form
                      onInput={() => leadEmail.current?.setCustomValidity("")}
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const d = new FormData(form);
                        if (
                          !String(d.get("email") ?? "").trim() &&
                          !String(d.get("linkedin") ?? "").trim()
                        ) {
                          leadEmail.current?.setCustomValidity(
                            "Enter an email address or a LinkedIn profile URL.",
                          );
                          form.reportValidity();
                          return;
                        }
                        void run(async () => {
                          const saved = await api<Lead>(
                            base + "/leads",
                            "POST",
                            Object.fromEntries(d),
                          );
                          await refresh();
                          form.reset();
                          nextFocus.current = `write-message-${saved.id}`;
                          setNotice(
                            "Lead saved to local D1. You can now write a message.",
                          );
                        });
                      }}
                    >
                      <label>
                        Name
                        <input
                          ref={leadName}
                          name="name"
                          required
                          maxLength={120}
                        />
                      </label>
                      <label>
                        Company
                        <input name="company" required maxLength={160} />
                      </label>
                      <label>
                        Email
                        <input
                          ref={leadEmail}
                          name="email"
                          type="email"
                          maxLength={254}
                          aria-describedby="lead-contact-help"
                        />
                      </label>
                      <label>
                        LinkedIn profile URL
                        <input
                          name="linkedin"
                          type="url"
                          aria-describedby="lead-contact-help"
                          placeholder="https://www.linkedin.com/in/…"
                        />
                      </label>
                      <p id="lead-contact-help" className="muted small">
                        Provide at least one contact method. No enrichment or
                        profile scraping occurs.
                      </p>
                      <button className="primary" disabled={busy}>
                        {busy ? "Saving…" : "Save lead"}
                      </button>
                    </form>
                  </section>
                </div>
              )}
              {page === "Review" && (
                <>
                  <div className="review-layout">
                    <section className="queue">
                      <div className="section-heading">
                        <h2>Drafts</h2>
                        <button
                          className="text-button"
                          disabled={!leads.length}
                          onClick={() => openDraft(null, leads[0].id)}
                        >
                          New draft
                        </button>
                      </div>
                      <div className="draft-list">
                        {messages.map((m) => (
                          <button
                            key={m.id}
                            aria-current={
                              selected?.id === m.id ? "true" : undefined
                            }
                            className={
                              "draft-item " +
                              (selected?.id === m.id ? "active" : "")
                            }
                            onClick={() => edit(m)}
                          >
                            <strong>{m.name}</strong>
                            <span>{m.subject || "LinkedIn message"}</span>
                            <small>
                              v{m.revision} ·{" "}
                              {m.approved_revision === m.revision
                                ? "Approved · not sent"
                                : "Needs review"}
                            </small>
                          </button>
                        ))}
                      </div>
                      {!messages.length && (
                        <p className="muted">Saved drafts will appear here.</p>
                      )}
                    </section>
                    {leads.length ? (
                      <DraftEditor
                        key={
                          selected?.id +
                          ":" +
                          selected?.revision +
                          ":" +
                          draftLead +
                          ":" +
                          editorEpoch
                        }
                        message={selected}
                        leadId={draftLead || leads[0].id}
                        leads={leads}
                        busy={busy}
                        onDirty={() => {
                          unsaved.current = true;
                        }}
                        onSave={(data) =>
                          run(async () => {
                            const saved = await api<Message>(
                              base +
                                "/messages" +
                                (selected ? "/" + selected.id : ""),
                              selected ? "PUT" : "POST",
                              data,
                            );
                            await refresh();
                            unsaved.current = false;
                            setSelected(saved);
                            setDraftLead(saved.lead_id);
                            nextFocus.current = "final-review-title";
                            setNotice(
                              "Draft saved. Review the exact saved version below before approving.",
                            );
                          })
                        }
                        onApprove={() =>
                          run(async () => {
                            await api(
                              base + "/messages/" + selected!.id + "/approve",
                              "POST",
                              { revision: selected!.revision },
                            );
                            await refresh();
                            setSelected({
                              ...selected!,
                              approved_revision: selected!.revision,
                            });
                            nextFocus.current = "final-review-title";
                            setNotice(
                              "Approved for the non-sending schedule. Nothing has been sent.",
                            );
                          })
                        }
                      />
                    ) : (
                      <section className="empty">
                        <h2>Add a lead first.</h2>
                        <p>Every draft belongs to a named recipient.</p>
                        <button onClick={() => navigate("Leads")}>
                          Go to leads →
                        </button>
                      </section>
                    )}
                  </div>
                </>
              )}
              {page === "Schedule" && (
                <>
                  <div className="notice">
                    Planning only. Approval records your decision; no scheduler
                    or sending connector runs.
                  </div>
                  {approved.length ? (
                    approved.map((m) => (
                      <article className="schedule-record" key={m.id}>
                        <div>
                          <p className="eyebrow">
                            {new Date(m.planned_at).getTime() < Date.now()
                              ? "PAST PLANNED TIME · NOT SENT"
                              : "APPROVED · NOT SENT"}
                          </p>
                          <h2>{m.subject || "LinkedIn message"}</h2>
                          <p>
                            From {m.sender}
                            <br />
                            To {m.recipient} · {m.channel}
                          </p>
                          <p>
                            {displayTime(m.planned_at)} · {zone}
                            <br />
                            <small>{m.planned_at} · UTC</small>
                          </p>
                          <p className="message-copy">{m.body}</p>
                        </div>
                        <button onClick={() => edit(m)}>
                          Review / revise →
                        </button>
                      </article>
                    ))
                  ) : (
                    <section className="empty">
                      <h2>Your schedule is clear.</h2>
                      <p>
                        Save and approve a future-dated draft to see it here.
                      </p>
                      <button onClick={() => navigate("Review")}>
                        Review drafts →
                      </button>
                    </section>
                  )}
                </>
              )}
              {page === "Connections" && (
                <>
                  <p className="muted intro">
                    Manual editing and local review work today. These services
                    require real setup before a future connected release.
                  </p>
                  <div className="connection-grid">
                    {Object.entries(connections).map(([name, c]) => (
                      <section className="panel" key={name}>
                        <p className="eyebrow">
                          {name === "ai" ? "WORKERS AI" : name.toUpperCase()}
                        </p>
                        <h2>
                          {name === "ai" ? "Not configured" : "Not connected"}
                        </h2>
                        <p className="muted">{c.reason}</p>
                        <span className="badge">Setup required</span>
                      </section>
                    ))}
                  </div>
                  <section className="section">
                    <h2>Before a connected pilot</h2>
                    <p className="muted">
                      Prove Google sign-in and Gmail consent, encrypted token
                      storage, model quality and usage, approval policy, opt-out
                      handling, and safe sending. Production identity and
                      provider access are not part of this prototype.
                    </p>
                  </section>
                </>
              )}
              {(page === "Overview" || page === "Review") && (
                <section className="section">
                  <h2>Local activity</h2>
                  {activity.length ? (
                    <ol className="activity">
                      {activity.slice(0, 6).map((a) => (
                        <li key={a.id}>
                          <span>
                            {a.action} · v{a.revision}
                            <small>{a.actor}</small>
                          </span>
                          <time>{displayTime(a.created_at)}</time>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="muted">
                      Your saved drafts and approval decisions will appear here.
                    </p>
                  )}
                </section>
              )}
            </>
          )}
          <footer>
            GTM OS / FIRST WORKING PROTOTYPE
            <span>Local authentication · No email sending</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
function DraftEditor({
  message,
  leadId,
  leads,
  busy,
  onDirty,
  onSave,
  onApprove,
}: {
  message: Message | null;
  leadId: string;
  leads: Lead[];
  busy: boolean;
  onDirty: () => void;
  onSave: (data: unknown) => Promise<void>;
  onApprove: () => Promise<void>;
}) {
  const [lead, setLead] = useState(leadId),
    [sender, setSender] = useState(message?.sender || "owner@example.com"),
    [channel, setChannel] = useState<"email" | "linkedin">(
      message?.channel || "email",
    ),
    [subject, setSubject] = useState(message?.subject || ""),
    [body, setBody] = useState(message?.body || ""),
    [time, setTime] = useState(
      message
        ? new Date(
            new Date(message.planned_at).getTime() -
              new Date(message.planned_at).getTimezoneOffset() * 60000,
          )
            .toISOString()
            .slice(0, 16)
        : initialTime(),
    );
  const [dirty, setDirty] = useState(!message),
    [confirmed, setConfirmed] = useState(false);
  const recipient = leads.find((l) => l.id === lead)?.[
    channel === "email" ? "email" : "linkedin"
  ];
  const date = new Date(time),
    validTime = Number.isFinite(date.getTime());
  function changed() {
    onDirty();
    setDirty(true);
    setConfirmed(false);
  }
  return (
    <section className="editor">
      <div className="section-heading">
        <h2 id="draft-title" tabIndex={-1}>
          {message ? "Message revision " + message.revision : "New message"}
        </h2>
        <span className="badge">
          {dirty
            ? "Unsaved changes"
            : message?.approved_revision === message?.revision
              ? "Approved · not sent"
              : "Saved · needs review"}
        </span>
      </div>
      <form
        onChange={changed}
        onSubmit={(e) => {
          e.preventDefault();
          if (!validTime) return;
          void onSave({
            lead_id: lead,
            sender,
            channel,
            subject,
            body,
            planned_at: date.toISOString(),
            timezone: zone,
            local_time: time,
            ...(message ? { revision: message.revision } : {}),
          });
        }}
      >
        <div className="field-pair">
          <label>
            Lead
            <select value={lead} onChange={(e) => setLead(e.target.value)}>
              {leads.map((l) => (
                <option value={l.id} key={l.id}>
                  {l.name} · {l.company}
                </option>
              ))}
            </select>
          </label>
          <label>
            Channel
            <select
              value={channel}
              onChange={(e) =>
                setChannel(e.target.value as "email" | "linkedin")
              }
            >
              <option value="email">Email</option>
              <option value="linkedin">LinkedIn · manual plan</option>
            </select>
          </label>
        </div>
        <label>
          Sender {channel === "email" ? "email" : "identity"}
          <input
            required
            type={channel === "email" ? "email" : "text"}
            value={sender}
            onChange={(e) => setSender(e.target.value)}
          />
          <small>Planning identity only. No mailbox is connected.</small>
        </label>
        <p className="recipient">
          Recipient:{" "}
          <strong>
            {recipient ||
              "Missing contact method — update the selected channel."}
          </strong>
        </p>
        <label>
          Subject
          <input
            required={channel === "email"}
            maxLength={250}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </label>
        <label>
          Message
          <textarea
            required
            rows={8}
            maxLength={10000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write a considered introduction. Use only facts you can support."
          />
        </label>
        <label>
          Planned date and time
          <input
            required
            type="datetime-local"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
          <small>
            {zone} · {validTime ? date.toISOString() : "Choose a valid time"}
          </small>
        </label>
        <p className="muted small">
          Your device timezone is used. For an ambiguous daylight-saving hour,
          the displayed UTC time is the exact instant being approved.
        </p>
        <button disabled={busy || !dirty || !recipient} className="primary">
          {busy
            ? "Saving…"
            : message
              ? "Save revision & clear approval"
              : "Save draft for review"}
        </button>
        {dirty && message && (
          <p className="muted small">
            Unsaved edits cannot be approved. Saving creates a new revision and
            clears the previous approval.
          </p>
        )}
      </form>
      {message && !dirty && (
        <section className="approval">
          <p className="eyebrow">EXACT SAVED VERSION / {message.revision}</p>
          <h2 id="final-review-title" tabIndex={-1}>
            Final review
          </h2>
          <dl>
            <dt>Sender</dt>
            <dd>{message.sender}</dd>
            <dt>Recipient</dt>
            <dd>{message.recipient}</dd>
            <dt>Channel</dt>
            <dd>{message.channel}</dd>
            <dt>Planned time</dt>
            <dd>
              {message.local_time.replace("T", " ")} · {message.timezone}
              <br />
              {message.planned_at} (UTC)
            </dd>
            <dt>Subject</dt>
            <dd>{message.subject || "—"}</dd>
          </dl>
          <p className="message-copy">{message.body}</p>
          <p className="muted small">
            Approval authority: Local demo owner. Verify claims and contact
            details. This decision never authorizes sending in this prototype.
          </p>
          {message.approved_revision === message.revision ? (
            <p className="notice">Approved for the non-sending schedule.</p>
          ) : (
            <>
              <label className="check">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                I reviewed this exact content, recipient and time.
              </label>
              <button
                className="primary"
                disabled={!confirmed || busy}
                onClick={() => void onApprove()}
              >
                {busy ? "Recording…" : "Approve for non-sending schedule"}
              </button>
            </>
          )}
        </section>
      )}
    </section>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
