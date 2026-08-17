import type { RawEvent } from "./raw-event";

export type ShopProfileSnapshot = {
  primaryDomain?: string;
  contactEmail?: string;
  countryCode?: string;
  currencyCode?: string;
  timezone?: string;
  shopifyPlan?: string;
  shopifyPlus?: boolean;
  partnerDevelopment?: boolean;
  shopCreatedAt?: string;
};

export type ShopProfileSnapshotInput = Omit<RawEvent<ShopProfileSnapshot>, "eventName" | "eventVersion"> & {
  eventId: string;
};
