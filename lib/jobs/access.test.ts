import { describe, expect, it } from "vitest";
import {
  canApplyToJob,
  canEditJob,
  canManageCv,
  canManageGovernment,
  canManageSavedJob,
  canSaveJob,
  canUseCandidateArea,
  canModerateJobs,
  canUpdateApplicationStatus,
  canViewApplicantContact,
  canViewApplication,
  canViewCandidateProfile,
  canViewCv,
  canViewJob,
  canWithdrawApplication,
  type Actor,
  type ApplicationFacts,
  type JobFacts,
} from "./access";

// The five people every rule is checked against.
const candidate: Actor = { userId: "u-candidate", role: "USER" };
const employer: Actor = { userId: "u-employer", role: "USER" }; // received it
const otherEmployer: Actor = { userId: "u-other", role: "USER" };
const admin: Actor = { userId: "u-admin", role: "ADMIN" };
const anonymous: Actor = null;

const job = (status: JobFacts["status"] = "ACTIVE"): JobFacts => ({
  postedById: "u-poster",
  businessOwnerId: "u-employer",
  status,
});

const application = (anonymized = false): ApplicationFacts => ({
  candidateUserId: "u-candidate",
  anonymized,
  job: job(),
});

const who = { candidate, employer, otherEmployer, admin, anonymous };
const expectRule = (
  rule: (a: Actor) => boolean,
  allowed: (keyof typeof who)[],
) => {
  for (const [name, actor] of Object.entries(who))
    expect(rule(actor), name).toBe(allowed.includes(name as keyof typeof who));
};

describe("jobs", () => {
  it("anyone sees active, closed and expired jobs", () => {
    for (const s of ["ACTIVE", "CLOSED", "EXPIRED"] as const)
      expectRule(
        (a) => canViewJob(a, job(s)),
        ["candidate", "employer", "otherEmployer", "admin", "anonymous"],
      );
  });

  it("drafts, pending, rejected and suspended: employer and admin only", () => {
    for (const s of [
      "DRAFT",
      "PENDING_REVIEW",
      "REJECTED",
      "SUSPENDED",
    ] as const)
      expectRule((a) => canViewJob(a, job(s)), ["employer", "admin"]);
  });

  it("the poster counts as the employer too", () => {
    expect(canEditJob({ userId: "u-poster", role: "USER" }, job())).toBe(true);
  });

  it("edit: employer and admin; a suspended job admin only", () => {
    expectRule((a) => canEditJob(a, job()), ["employer", "admin"]);
    expectRule((a) => canEditJob(a, job("SUSPENDED")), ["admin"]);
  });

  it("apply: signed in, not the employer, active jobs only", () => {
    expectRule(
      (a) => canApplyToJob(a, job()),
      ["candidate", "otherEmployer", "admin"],
    );
    expectRule((a) => canApplyToJob(a, job("CLOSED")), []);
  });

  it("moderation and government: admin only", () => {
    expectRule(canModerateJobs, ["admin"]);
    expectRule(canManageGovernment, ["admin"]);
  });
});

describe("applications", () => {
  it("view: the candidate, the employer who received it, admin", () => {
    expectRule(
      (a) => canViewApplication(a, application()),
      ["candidate", "employer", "admin"],
    );
  });

  it("contact details: receiving employer and admin, never once anonymised", () => {
    expectRule(
      (a) => canViewApplicantContact(a, application()),
      ["employer", "admin"],
    );
    expectRule((a) => canViewApplicantContact(a, application(true)), []);
  });

  it("status changes by the employer; withdrawal by the candidate", () => {
    expectRule(
      (a) => canUpdateApplicationStatus(a, application()),
      ["employer", "admin"],
    );
    expectRule((a) => canWithdrawApplication(a, application()), ["candidate"]);
  });
});

describe("CVs", () => {
  const cv = { ownerUserId: "u-candidate", status: "READY" as const };

  it("owner, admin, and an employer who received an application with it", () => {
    expectRule(
      (a) => canViewCv(a, cv, [application()]),
      ["candidate", "employer", "admin"],
    );
  });

  it("no application means no employer access", () => {
    expectRule((a) => canViewCv(a, cv, []), ["candidate", "admin"]);
  });

  it("an anonymised application no longer grants access", () => {
    expectRule(
      (a) => canViewCv(a, cv, [application(true)]),
      ["candidate", "admin"],
    );
  });

  it("an application by someone else does not unlock this CV", () => {
    const foreign = { ...application(), candidateUserId: "u-someone" };
    expectRule((a) => canViewCv(a, cv, [foreign]), ["candidate", "admin"]);
  });

  it("only READY files are ever served", () => {
    for (const status of ["UPLOADING", "REJECTED", "DELETED"] as const)
      expectRule((a) => canViewCv(a, { ...cv, status }, [application()]), []);
  });

  it("only the owner manages a CV", () => {
    expectRule((a) => canManageCv(a, cv), ["candidate"]);
  });
});

describe("candidate profiles", () => {
  const profile = (visibility: "PRIVATE" | "APPLIED_ONLY" | "EMPLOYERS") => ({
    userId: "u-candidate",
    visibility,
  });
  // employer received an application; otherEmployer is a verified employer.
  const ctxFor = (a: Actor) => ({
    receivedApplication: a?.userId === "u-employer",
    isVerifiedEmployer: a?.userId === "u-other" || a?.userId === "u-employer",
  });

  it("PRIVATE: self and admin", () => {
    expectRule(
      (a) => canViewCandidateProfile(a, profile("PRIVATE"), ctxFor(a)),
      ["candidate", "admin"],
    );
  });

  it("APPLIED_ONLY: plus employers the candidate applied to", () => {
    expectRule(
      (a) => canViewCandidateProfile(a, profile("APPLIED_ONLY"), ctxFor(a)),
      ["candidate", "employer", "admin"],
    );
  });

  it("EMPLOYERS: plus any verified employer, never anonymous", () => {
    expectRule(
      (a) => canViewCandidateProfile(a, profile("EMPLOYERS"), ctxFor(a)),
      ["candidate", "employer", "otherEmployer", "admin"],
    );
  });
});

describe("candidate area", () => {
  it("is open to any signed-in user, never anonymous", () => {
    expectRule(canUseCandidateArea, [
      "candidate",
      "employer",
      "otherEmployer",
      "admin",
    ]);
  });

  it("saves only open jobs, signed in", () => {
    expectRule(
      (a) => canSaveJob(a, job("ACTIVE")),
      ["candidate", "employer", "otherEmployer", "admin"],
    );
    for (const status of ["DRAFT", "CLOSED", "EXPIRED", "SUSPENDED"] as const)
      expectRule((a) => canSaveJob(a, job(status)), []);
  });

  it("lets only the owner manage a saved job, not even admins", () => {
    expectRule(
      (a) => canManageSavedJob(a, { userId: "u-candidate" }),
      ["candidate"],
    );
  });
});
