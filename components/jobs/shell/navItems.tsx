"use client";

import { useTranslations } from "next-intl";
import { JOB_CATEGORIES, POPULAR_CATEGORY_IDS } from "@/lib/jobs/taxonomy";
import {
  GOV_TABS,
  companiesPath,
  governmentPath,
  meAlertsPath,
  meApplicationsPath,
  meSavedPath,
  overseasPath,
  searchPath,
} from "@/lib/jobs/routes";
import { taxonomyIcon } from "../icons";
import type { NavMenuItem } from "./NavMenu";

const GOV_LABEL: Record<(typeof GOV_TABS)[number]["tab"], string> = {
  vacancies: "nav.govVacancies",
  exams: "nav.govExams",
  results: "nav.govResults",
  notices: "nav.govNotices",
};

// The header's links, shared by the desktop menus and the phone menu.
export function useJobsNav() {
  const t = useTranslations("jobs");
  const categories: NavMenuItem[] = POPULAR_CATEGORY_IDS.map((id) => {
    const c = JOB_CATEGORIES.find((x) => x.id === id)!;
    const Icon = taxonomyIcon(c.icon);
    return {
      href: searchPath({ category: id }),
      label: t(c.labelKey),
      icon: <Icon aria-hidden className="size-4 text-jobs-muted" />,
    };
  });
  const government: NavMenuItem[] = GOV_TABS.map(({ tab }) => ({
    href: governmentPath(tab),
    label: t(GOV_LABEL[tab]),
  }));
  return {
    categories,
    allJobs: { href: searchPath(), label: t("nav.allJobs") },
    government,
    allGovernment: { href: governmentPath(), label: t("nav.allGovernment") },
    overseas: { href: overseasPath(), label: t("nav.overseas") },
    companies: { href: companiesPath(), label: t("nav.companies") },
    account: [
      { href: meSavedPath(), label: t("nav.saved") },
      { href: meApplicationsPath(), label: t("nav.applications") },
      { href: meAlertsPath(), label: t("nav.alerts") },
    ] satisfies NavMenuItem[],
  };
}
