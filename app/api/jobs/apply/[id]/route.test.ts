import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const contact = vi.fn();
const limit = vi.fn();
vi.mock("@/lib/jobs/queries", () => ({
  getDirectApplyContact: (...a: unknown[]) => contact(...a),
}));
vi.mock("@/lib/redis", () => ({
  rateLimit: () => limit(),
  redis: { incr: async () => 1, expire: async () => 1 },
}));

const ID = "cabcdefghijklmnopqrstuvwx";
const JOB = {
  id: ID,
  slug: "cook",
  title: "Cook",
  applyMethods: ["WHATSAPP"],
  applyWhatsapp: "94712345678",
  applyEmail: null,
};
const call = async (id: string, query: string) => {
  const { GET } = await import("./route");
  return GET(
    new NextRequest(`http://jobs.test/api/jobs/apply/${id}?${query}`),
    {
      params: Promise.resolve({ id }),
    },
  );
};

describe("/api/jobs/apply/[id]", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("JOBS_ENABLED", "true");
    limit.mockResolvedValue({ allowed: true });
  });

  it("is a 404 while the jobs site is off", async () => {
    vi.stubEnv("JOBS_ENABLED", "false");
    expect((await call(ID, "via=whatsapp")).status).toBe(404);
  });

  it("redirects to WhatsApp for a job that offers it, without caching", async () => {
    contact.mockResolvedValue(JOB);
    const res = await call(ID, "via=whatsapp");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toMatch(
      /^https:\/\/wa\.me\/94712345678\?text=/,
    );
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("is a 404 for a method the job does not offer", async () => {
    contact.mockResolvedValue(JOB);
    expect((await call(ID, "via=email")).status).toBe(404);
  });

  it("is a 404 for a closed or unknown job, a bad id or a bad method", async () => {
    contact.mockResolvedValue(null);
    expect((await call(ID, "via=whatsapp")).status).toBe(404);
    expect((await call("not-an-id", "via=whatsapp")).status).toBe(404);
    expect((await call(ID, "via=sms")).status).toBe(404);
  });

  it("is a 429 over the rate limit and never reads the job", async () => {
    limit.mockResolvedValue({ allowed: false });
    expect((await call(ID, "via=whatsapp")).status).toBe(429);
    expect(contact).not.toHaveBeenCalled();
  });
});
