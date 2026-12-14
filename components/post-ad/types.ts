import { DEFAULT_JOB_THUMBNAIL } from "@/lib/listings/defaultImages";
export type PricingType = "fixed" | "startingFrom" | "contact" | "free";

export type LocationType = "single" | "branches" | "islandwide";

export type PromotionType = "none" | "discount" | "coupon";

export type SellerMode = "personal" | "shop";

export type AdDraft = {
  categoryId: string;
  subcategoryId: string;
  title: string;
  description: string;
  /** Dynamic per-category answers, keyed by field.key */
  attributes: Record<string, string | number | boolean>;
  images: string[];
  videoUrl: string;

  // Price & deal
  pricingType: PricingType;
  price: string;
  negotiable: boolean;
  promotionType: PromotionType;
  promotionDetail: string;

  // Location & availability
  locationType: LocationType;
  district: string;
  city: string;
  area: string;
  selectedBranchIds: string[];
  deliveryAvailable: boolean;
  islandwideDelivery: boolean;

  // Seller
  sellerMode: SellerMode;
  shopId: string;

  // Contact (folded into the Seller step)
  contactPhone: string;
  showPhone: boolean;
  whatsapp: boolean;

  // Publish
  policyAccepted: boolean;
};

export const EMPTY_DRAFT: AdDraft = {
  categoryId: "",
  subcategoryId: "",
  title: "",
  description: "",
  attributes: {},
  images: [],
  videoUrl: "",

  pricingType: "fixed",
  price: "",
  negotiable: false,
  promotionType: "none",
  promotionDetail: "",

  locationType: "single",
  district: "",
  city: "",
  area: "",
  selectedBranchIds: [],
  deliveryAvailable: false,
  islandwideDelivery: false,

  sellerMode: "personal",
  shopId: "",

  contactPhone: "",
  showPhone: true,
  whatsapp: true,

  policyAccepted: false,
};

// Photos per ad, by category (free plan; the same check runs on the
// server in lib/listings/adPayload.ts):
//   jobs, education  optional, at most 1 (a logo or poster; jobs fall back
//                    to the default vacancy thumbnail)
//   services         exactly 1 (one picture of the work or the provider)
//   everything else  1 to 5
export function getImageLimits(categoryId: string): {
  min: number;
  max: number;
} {
  if (categoryId === "jobs" || categoryId === "education") {
    return { min: 0, max: 1 };
  }
  if (categoryId === "services") return { min: 1, max: 1 };
  return { min: 1, max: 5 };
}

export function getCoverImage(draft: AdDraft): string | null {
  if (draft.images[0]) return draft.images[0];
  if (draft.categoryId === "jobs") return DEFAULT_JOB_THUMBNAIL;
  return null;
}

export const STEPS = [
  { id: "details", label: "Details" },
  { id: "photos", label: "Photos" },
  { id: "price", label: "Price & Deal" },
  { id: "location", label: "Location" },
  { id: "seller", label: "Seller" },
  { id: "preview", label: "Preview" },
] as const;

export type StepId = (typeof STEPS)[number]["id"];
