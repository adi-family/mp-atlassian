import { agents, events, secrets, trigger } from "@adi/sdk";

if (!trigger.hasPayload()) {
  console.log("[atlassian-webhook] empty payload (manual test fire) — nothing to process");
  process.exit(0);
}

const rawBytes = await trigger.rawPayload();
const headers = await trigger.headers();

const secretVar = trigger.extra("webhook_secret_env", "ATLASSIAN_WEBHOOK_SECRET")!;
const webhookSecret = await secrets.get(secretVar);
const signature = headers["x-hub-signature"] ?? headers["x-hub-signature-256"];

if (webhookSecret) {
  if (!signature?.trim()) {
    console.error("[atlassian-webhook] missing X-Hub-Signature header");
    process.exit(1);
  }
  if (
    !trigger.verifyHmac({
      secret: webhookSecret,
      signature,
      payload: rawBytes,
      algorithm: "sha256",
      prefix: "sha256=",
    })
  ) {
    console.error("[atlassian-webhook] invalid X-Hub-Signature");
    process.exit(1);
  }
} else {
  console.warn(
    `[atlassian-webhook] ${secretVar} is not set — skipping X-Hub-Signature verification`,
  );
}

let payload: Record<string, any>;
try {
  payload = JSON.parse(new TextDecoder().decode(rawBytes));
} catch (err) {
  console.error(`[atlassian-webhook] payload is not valid JSON: ${err}`);
  process.exit(1);
}

function cleanSegment(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

let product = "atlassian";
let rawEvent = "event";
let key = "";
let title = "";
let actor = "";
let status = "";
let projectOrRepo = "";
let url = "";

const bitbucketEventKey = headers["x-event-key"];
if (bitbucketEventKey) {
  product = "bitbucket";
  rawEvent = bitbucketEventKey.replace(/:/g, ".");
  const pr = payload.pullrequest;
  const issue = payload.issue;
  const repo = payload.repository;
  projectOrRepo = repo?.full_name ?? repo?.name ?? "";
  actor = payload.actor?.display_name ?? payload.actor?.nickname ?? "";
  key = pr?.id ? `#${pr.id}` : issue?.id ? `#${issue.id}` : "";
  title =
    pr?.title ??
    issue?.title ??
    payload.push?.changes?.[0]?.new?.target?.message?.split("\n")[0] ??
    rawEvent;
  status = pr?.state ?? issue?.state ?? "";
  url = pr?.links?.html?.href ?? issue?.links?.html?.href ?? repo?.links?.html?.href ?? "";
} else if (typeof payload.webhookEvent === "string" || payload.issue) {
  product = "jira";
  rawEvent = String(payload.webhookEvent ?? "event").replace(/^jira:/i, "");
  const issue = payload.issue ?? {};
  const fields = issue.fields ?? {};
  key = issue.key ?? "";
  title =
    fields.summary ??
    (typeof payload.comment?.body === "string" ? payload.comment.body.slice(0, 120) : "") ??
    rawEvent;
  actor =
    payload.user?.displayName ??
    payload.comment?.author?.displayName ??
    fields.reporter?.displayName ??
    "";
  status = fields.status?.name ?? "";
  projectOrRepo = fields.project?.key ?? fields.project?.name ?? "";
  if (typeof issue.self === "string" && key) {
    try {
      const origin = new URL(issue.self).origin;
      url = `${origin}/browse/${key}`;
    } catch {
      url = issue.self;
    }
  }
} else if (payload.page || payload.blogpost || payload.space || payload.eventType) {
  product = "confluence";
  rawEvent = String(payload.eventType ?? payload.event ?? "event").replace(/^confluence:/i, "");
  const page = payload.page ?? payload.blogpost ?? {};
  key = page.id ? String(page.id) : "";
  title = page.title ?? payload.comment?.title ?? rawEvent;
  actor = payload.userAccountId ?? payload.user?.displayName ?? "";
  projectOrRepo = page.spaceKey ?? payload.space?.key ?? "";
  url = page.self ?? "";
} else {
  rawEvent = String(payload.event ?? payload.type ?? "event");
  title = String(payload.title ?? payload.summary ?? rawEvent);
}

const normalizedEvent = cleanSegment(rawEvent) || "event";
const eventKey = product === "atlassian" ? normalizedEvent : `${product}.${normalizedEvent}`;

console.log(
  `[atlassian-webhook] ${eventKey}${key ? ` ${key}` : ""}: ${title || "(untitled)"}${url ? ` (${url})` : ""}`,
);

const summary = {
  product,
  event: normalizedEvent,
  event_key: eventKey,
  ...(key ? { key } : {}),
  title: title || "(untitled)",
  ...(projectOrRepo ? { project: projectOrRepo } : {}),
  ...(status ? { status } : {}),
  ...(actor ? { actor } : {}),
  ...(url ? { url } : {}),
  ...(headers["x-atlassian-webhook-identifier"]
    ? { webhook_id: headers["x-atlassian-webhook-identifier"] }
    : {}),
  ...(headers["x-request-uuid"] ? { delivery_id: headers["x-request-uuid"] } : {}),
};

if (trigger.extraBool("emit_events", true)) {
  const eventName = `atlassian.${eventKey}`;
  try {
    await events.emit(eventName, summary);
  } catch (err) {
    console.error(`[atlassian-webhook] failed to emit ${eventName}: ${err}`);
  }
}

const agent = trigger.extra("agent");
const eventsRaw = trigger.extra(
  "events",
  "jira.issue_created,jira.comment_created,bitbucket.pullrequest.created",
)!;
const allowedEvents =
  eventsRaw === "*"
    ? null
    : new Set(
        eventsRaw
          .split(",")
          .map((s) => cleanSegment(s.trim().replace(/^jira:/i, "jira.").replace(/:/g, ".")))
          .filter(Boolean),
      );

const matchesEvent =
  !allowedEvents ||
  allowedEvents.has(eventKey) ||
  allowedEvents.has(normalizedEvent) ||
  allowedEvents.has(product);

if (agent && matchesEvent) {
  const lines = [
    `Atlassian ${eventKey}${key ? ` (${key})` : ""}: ${title || "(untitled)"}`,
    projectOrRepo ? `Project/Repo: ${projectOrRepo}` : "",
    status ? `Status: ${status}` : "",
    actor ? `Actor: ${actor}` : "",
    url ? `URL: ${url}` : "",
    "",
    "Use the atlassian MCP server to inspect the full Jira work item, Confluence page, or Bitbucket pull request context and comments, then summarize findings and recommended next steps.",
  ].filter((line, idx, arr) => line !== "" || (idx > 0 && idx < arr.length - 1));

  try {
    await agents.run(agent, { message: lines.join("\n") });
  } catch (err) {
    console.error(`[atlassian-webhook] failed to launch agent ${agent}: ${err}`);
    process.exit(1);
  }
}
