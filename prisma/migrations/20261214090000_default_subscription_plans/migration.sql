-- Reference data every environment needs: the subscription plans the pricing
-- and upgrade pages list, and the "free" plan the expiry cron moves lapsed
-- businesses to (app/api/cron/expire). Same values as prisma/seed.ts
-- seedPlans(). A plan that already exists (by name) is left as it is, so
-- databases that were seeded, or edited by an admin, keep their values.

INSERT INTO "subscription_plans" (
  "id", "name", "displayName", "priceUsd", "priceLkr",
  "maxListings", "maxImagesPerListing", "maxBranches",
  "hasBusinessProfile", "hasAnalytics", "hasRealtimeAlerts",
  "hasDigitalMarketing", "hasWhatsappBroadcast", "hasPrioritySearch",
  "hasApiAccess", "listingDurationDays", "monthlyFreeBoosts", "supportLevel",
  "badgeFastTrack", "badgeFree", "homepageFeatureWeekly", "sortOrder"
)
VALUES
  ('plan_free', 'free', 'Free', 0, 0,
   3, 3, 1,
   false, false, false,
   false, false, false,
   false, 30, 0, 'community',
   false, true, false, 0),
  ('plan_basic', 'basic', 'Basic', 9, 2900,
   15, 5, 2,
   true, false, true,
   false, false, false,
   false, 60, 1, 'email',
   false, false, false, 1),
  ('plan_pro', 'pro', 'Pro', 25, 7900,
   NULL, 8, 5,
   true, true, true,
   true, true, true,
   false, NULL, 5, 'priority',
   true, false, true, 2)
ON CONFLICT ("name") DO NOTHING;
