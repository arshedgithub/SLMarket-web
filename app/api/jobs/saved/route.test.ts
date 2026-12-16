import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const actor = vi.fn();
const saveJob = vi.fn();
const unsaveJob = vi.fn();

vi.mock("@/lib/jobs/viewer", () => ({ getActor: () => actor() }));
vi.mock("@/lib/jobs/saved", () => ({
  saveJob: (...a: unknown[]) => saveJob(...a),
  unsaveJob: (...a: unknown[]) => unsaveJob(...a),
}));
vi.mock("@/lib/redis", () => ({ rateLimit: async () => ({ allowed: true }) }));

const JOB = "cabcdefghijklmnopqrstuvwx";
const post = (body: unknown) =>
  new NextRequest("http://jobs.test/api/jobs/saved", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });

describe("/api/jobs/saved", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("JOBS_ENABLED", "true");
  });

  it("is a 404 while the jobs site is off", async () => {
    vi.stubEnv("JOBS_ENABLED", "false");
    const { POST } = await import("./route");
    expect((await POST(post({ jobId: JOB }))).status).toBe(404);
  });

  it("needs a signed-in user", async () => {
    actor.mockResolvedValue(null);
    const { POST } = await import("./route");
    expect((await POST(post({ jobId: JOB }))).status).toBe(401);
    expect(saveJob).not.toHaveBeenCalled();
  });

  it("rejects ids that are not job ids", async () => {
    actor.mockResolvedValue({ userId: "u1", role: "USER" });
    const { POST } = await import("./route");
    expect((await POST(post({ jobId: "../../etc" }))).status).toBe(400);
  });

  it("saves for the signed-in actor only", async () => {
    const a = { userId: "u1", role: "USER" };
    actor.mockResolvedValue(a);
    saveJob.mockResolvedValue("saved");
    const { POST } = await import("./route");
    expect((await POST(post({ jobId: JOB }))).status).toBe(201);
    expect(saveJob).toHaveBeenCalledWith(a, JOB);
  });

  it("reports a job that is no longer open", async () => {
    actor.mockResolvedValue({ userId: "u1", role: "USER" });
    saveJob.mockResolvedValue("not-found");
    const { POST } = await import("./route");
    expect((await POST(post({ jobId: JOB }))).status).toBe(404);
  });

  it("removes the actor's own saved job", async () => {
    const a = { userId: "u1", role: "USER" };
    actor.mockResolvedValue(a);
    const { DELETE } = await import("./route");
    const res = await DELETE(
      new NextRequest(`http://jobs.test/api/jobs/saved?jobId=${JOB}`, {
        method: "DELETE",
      }),
    );
    expect(res.status).toBe(200);
    expect(unsaveJob).toHaveBeenCalledWith(a, JOB);
  });
});
