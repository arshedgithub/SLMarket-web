import nodemailer from "nodemailer";

/*
 * Email providers for the jobs platform (structure only: nothing calls
 * these yet; lib/email.ts still sends today's marketplace mail).
 *
 *   transactional  verification codes, password resets, application
 *                  notifications              EMAIL_TRANSACTIONAL_PROVIDER
 *   alerts         job alert digests          EMAIL_ALERTS_PROVIDER
 *
 * Providers: "resend" (RESEND_API_KEY), "brevo" (BREVO_API_KEY), or "log"
 * (local development: nodemailer prints the message, nothing leaves the
 * machine; refused in production). Every alert carries one-click
 * unsubscribe headers (RFC 8058) and alerts stop at ALERTS_DAILY_CAP a day
 * (default 280, inside the free tier).
 *
 * Never log message bodies or addresses outside the "log" provider.
 */

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  from: string;
  headers?: Record<string, string>;
  tag?: string; // provider-side category, e.g. "job-alert"
};

export type SendResult = { provider: ProviderName; id: string | null };

export interface EmailProvider {
  readonly name: ProviderName;
  send(message: EmailMessage): Promise<SendResult>;
}

export const PROVIDER_NAMES = ["resend", "brevo", "log"] as const;
export type ProviderName = (typeof PROVIDER_NAMES)[number];

type Env = Record<string, string | undefined>;
type Fetch = typeof fetch;

// ─── Providers ───────────────────────────────────────────────────────────────

export function resendProvider(
  apiKey: string,
  fetchImpl: Fetch = fetch,
): EmailProvider {
  return {
    name: "resend",
    async send(m) {
      const res = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: m.from,
          to: [m.to],
          subject: m.subject,
          html: m.html,
          text: m.text,
          headers: m.headers,
          tags: m.tag ? [{ name: "category", value: m.tag }] : undefined,
        }),
      });
      if (!res.ok) throw new Error(`Resend responded ${res.status}`);
      const body = (await res.json().catch(() => ({}))) as { id?: string };
      return { provider: "resend", id: body.id ?? null };
    },
  };
}

// "SLMarket Jobs <alerts@jobs.slmarket.lk>" -> { name, email }
export function parseAddress(from: string): { name?: string; email: string } {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
  return m ? { name: m[1] || undefined, email: m[2] } : { email: from.trim() };
}

export function brevoProvider(
  apiKey: string,
  fetchImpl: Fetch = fetch,
): EmailProvider {
  return {
    name: "brevo",
    async send(m) {
      const res = await fetchImpl("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender: parseAddress(m.from),
          to: [{ email: m.to }],
          subject: m.subject,
          htmlContent: m.html,
          textContent: m.text,
          headers: m.headers,
          tags: m.tag ? [m.tag] : undefined,
        }),
      });
      if (!res.ok) throw new Error(`Brevo responded ${res.status}`);
      const body = (await res.json().catch(() => ({}))) as {
        messageId?: string;
      };
      return { provider: "brevo", id: body.messageId ?? null };
    },
  };
}

// Local development only: nodemailer's JSON transport builds the message
// and prints its envelope and subject. Nothing is sent.
export function logProvider(): EmailProvider {
  const transport = nodemailer.createTransport({ jsonTransport: true });
  return {
    name: "log",
    async send(m) {
      const info = await transport.sendMail({ ...m });
      console.info(
        `[email:log] to=${m.to} subject=${JSON.stringify(m.subject)}`,
      );
      return { provider: "log", id: info.messageId ?? null };
    },
  };
}

// ─── Choosing a provider ─────────────────────────────────────────────────────

function pick(name: string | undefined, fallback: ProviderName): ProviderName {
  const n = name?.trim().toLowerCase();
  return (PROVIDER_NAMES as readonly string[]).includes(n ?? "")
    ? (n as ProviderName)
    : fallback;
}

export function providerFor(
  stream: "transactional" | "alerts",
  env: Env = process.env,
  fetchImpl: Fetch = fetch,
): EmailProvider {
  const name =
    stream === "transactional"
      ? pick(env.EMAIL_TRANSACTIONAL_PROVIDER, "resend")
      : pick(env.EMAIL_ALERTS_PROVIDER, "brevo");
  if (name === "log") {
    if (env.NODE_ENV === "production")
      throw new Error("The log email provider is not allowed in production.");
    return logProvider();
  }
  const key = name === "resend" ? env.RESEND_API_KEY : env.BREVO_API_KEY;
  if (!key?.trim())
    throw new Error(
      `${name === "resend" ? "RESEND_API_KEY" : "BREVO_API_KEY"} is not set.`,
    );
  return name === "resend"
    ? resendProvider(key.trim(), fetchImpl)
    : brevoProvider(key.trim(), fetchImpl);
}

// ─── Alerts ──────────────────────────────────────────────────────────────────

export const DEFAULT_ALERTS_DAILY_CAP = 280;

export function alertsDailyCap(env: Env = process.env): number {
  const n = Number(env.ALERTS_DAILY_CAP);
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_ALERTS_DAILY_CAP;
}

// One-click unsubscribe (RFC 8058): an https URL that unsubscribes on POST,
// plus an optional mailto. Gmail and Yahoo require both headers for bulk mail.
export function unsubscribeHeaders(
  url: string,
  mailto?: string,
): Record<string, string> {
  if (!/^https:\/\//.test(url))
    throw new Error("The unsubscribe URL must be https.");
  const targets = [`<${url}>`, ...(mailto ? [`<mailto:${mailto}>`] : [])];
  return {
    "List-Unsubscribe": targets.join(", "),
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

export type AlertEmail = Omit<EmailMessage, "from" | "headers" | "tag"> & {
  unsubscribeUrl: string; // required: an alert without it is never sent
};

// Builds the provider message for a job alert. The caller checks the daily
// cap (sentToday) first; this refuses once it is reached.
export function buildAlertMessage(
  alert: AlertEmail,
  sentToday: number,
  env: Env = process.env,
): EmailMessage {
  if (sentToday >= alertsDailyCap(env))
    throw new Error("The daily alert cap is reached.");
  const from = env.EMAIL_FROM_ALERTS?.trim();
  if (!from) throw new Error("EMAIL_FROM_ALERTS is not set.");
  const { unsubscribeUrl, ...rest } = alert;
  return {
    ...rest,
    from,
    tag: "job-alert",
    headers: unsubscribeHeaders(unsubscribeUrl),
  };
}
