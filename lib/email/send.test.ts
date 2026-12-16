import { describe, expect, it, vi } from "vitest";
import {
  alertsDailyCap,
  buildAlertMessage,
  parseAddress,
  providerFor,
  unsubscribeHeaders,
} from "./send";

const okFetch = (body: object) =>
  vi.fn(
    async () => new Response(JSON.stringify(body), { status: 200 }),
  ) as unknown as typeof fetch;

const message = {
  to: "seeker@example.com",
  subject: "3 new jobs",
  html: "<p>Hi</p>",
  text: "Hi",
  from: "SLMarket Jobs <alerts@example.com>",
};

describe("providerFor", () => {
  it("defaults to Resend for transactional and Brevo for alerts", () => {
    const env = { RESEND_API_KEY: "r", BREVO_API_KEY: "b" };
    expect(providerFor("transactional", env).name).toBe("resend");
    expect(providerFor("alerts", env).name).toBe("brevo");
  });

  it("needs the provider's key", () => {
    expect(() => providerFor("alerts", {})).toThrow("BREVO_API_KEY");
  });

  it("allows the log provider outside production only", () => {
    expect(providerFor("alerts", { EMAIL_ALERTS_PROVIDER: "log" }).name).toBe(
      "log",
    );
    expect(() =>
      providerFor("alerts", {
        EMAIL_ALERTS_PROVIDER: "log",
        NODE_ENV: "production",
      }),
    ).toThrow();
  });

  it("sends the Resend payload", async () => {
    const f = okFetch({ id: "abc" });
    const r = await providerFor(
      "transactional",
      { RESEND_API_KEY: "key" },
      f,
    ).send(message);
    expect(r).toEqual({ provider: "resend", id: "abc" });
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(JSON.parse(init.body).to).toEqual(["seeker@example.com"]);
  });

  it("sends the Brevo payload with a parsed sender", async () => {
    const f = okFetch({ messageId: "m1" });
    const r = await providerFor("alerts", { BREVO_API_KEY: "key" }, f).send(
      message,
    );
    expect(r).toEqual({ provider: "brevo", id: "m1" });
    const body = JSON.parse(
      (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1].body,
    );
    expect(body.sender).toEqual({
      name: "SLMarket Jobs",
      email: "alerts@example.com",
    });
  });
});

describe("alerts", () => {
  it("adds one-click unsubscribe headers", () => {
    expect(
      unsubscribeHeaders("https://jobs.example/u/t", "u@example.com"),
    ).toEqual({
      "List-Unsubscribe": "<https://jobs.example/u/t>, <mailto:u@example.com>",
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
    expect(() => unsubscribeHeaders("http://insecure")).toThrow();
  });

  it("builds an alert with headers and stops at the daily cap", () => {
    const env = {
      EMAIL_FROM_ALERTS: "Alerts <a@example.com>",
      ALERTS_DAILY_CAP: "2",
    };
    const alert = {
      to: "s@example.com",
      subject: "s",
      html: "h",
      text: "t",
      unsubscribeUrl: "https://x/u",
    };
    const m = buildAlertMessage(alert, 1, env);
    expect(m.headers?.["List-Unsubscribe-Post"]).toBe(
      "List-Unsubscribe=One-Click",
    );
    expect(m.tag).toBe("job-alert");
    expect(() => buildAlertMessage(alert, 2, env)).toThrow("cap");
  });

  it("defaults the cap to 280", () => {
    expect(alertsDailyCap({})).toBe(280);
    expect(alertsDailyCap({ ALERTS_DAILY_CAP: "abc" })).toBe(280);
    expect(alertsDailyCap({ ALERTS_DAILY_CAP: "50" })).toBe(50);
  });

  it("parses sender addresses", () => {
    expect(parseAddress("a@example.com")).toEqual({ email: "a@example.com" });
  });
});
