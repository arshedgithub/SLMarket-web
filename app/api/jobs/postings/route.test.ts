import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const actor = vi.fn();
const create = vi.fn();
vi.mock("@/lib/jobs/viewer", () => ({ getActor: () => actor() }));
vi.mock("@/lib/redis", () => ({ rateLimit: async () => ({ allowed: true }) }));
vi.mock("@/lib/jobs/posting", async () => {
  const schema = await import("@/lib/jobs/postingSchema");
  return {
    validatePosting: (input: unknown) =>
      schema.parseJobPosting(input, {
        inAppApply: false,
        isCategory: (c: string) => c === "driver",
        isDistrict: (d: string) => d === "Colombo",
        isBenefit: () => true,
      }),
    createJobPosting: (...a: unknown[]) => create(...a),
  };
});

const BODY = {
  title: "Delivery Driver",
  category: "driver",
  employmentType: "FULL_TIME",
  district: "Colombo",
  description:
    "Deliver parcels around Colombo on set routes in a company van. Fuel and servicing are paid by us.",
  applyMethods: ["EMAIL"],
  applyEmail: "jobs@example.com",
};
const post = (body: unknown) =>
  new NextRequest("http://jobs.test/api/jobs/postings", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });

describe("POST /api/jobs/postings", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("JOBS_ENABLED", "true");
  });

  it("needs sign-in", async () => {
    actor.mockResolvedValue(null);
    const { POST } = await import("./route");
    expect((await POST(post(BODY))).status).toBe(401);
  });

  it("returns validation problems with their field paths", async () => {
    actor.mockResolvedValue({ userId: "u1", role: "USER" });
    const { POST } = await import("./route");
    const res = await POST(
      post({ ...BODY, title: "", applyEmail: "not-an-email" }),
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    const paths = data.issues.map((i: { path: string }) => i.path);
    expect(paths).toContain("title");
    expect(create).not.toHaveBeenCalled();
  });

  it("creates and passes the business choice through", async () => {
    actor.mockResolvedValue({ userId: "u1", role: "USER" });
    create.mockResolvedValue({
      ok: true,
      id: "j1",
      slug: "delivery-driver",
      status: "PENDING_REVIEW",
    });
    const { POST } = await import("./route");
    const res = await POST(post({ ...BODY, businessProfileId: "b1" }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      id: "j1",
      slug: "delivery-driver",
      status: "PENDING_REVIEW",
    });
    expect(create.mock.calls[0][0]).toEqual({ userId: "u1", role: "USER" });
    expect(create.mock.calls[0][1]).toBe("b1");
  });

  it("passes limit errors through with their code", async () => {
    actor.mockResolvedValue({ userId: "u1", role: "USER" });
    create.mockResolvedValue({
      ok: false,
      status: 429,
      code: "daily_posts",
      message: "You can post up to 5 jobs a day.",
    });
    const { POST } = await import("./route");
    const res = await POST(post(BODY));
    expect(res.status).toBe(429);
    expect((await res.json()).code).toBe("daily_posts");
  });
});
