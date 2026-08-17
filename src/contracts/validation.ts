import { BonyValidationError } from "../errors";
import type { JsonValue, RawEvent } from "./raw-event";
import type { ShopProfileSnapshot } from "./shop-profile";

const isoDatePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;
const profileFields = new Set([
  "primaryDomain",
  "contactEmail",
  "countryCode",
  "currencyCode",
  "timezone",
  "shopifyPlan",
  "shopifyPlus",
  "partnerDevelopment",
  "shopCreatedAt",
]);

function fail(message: string): never {
  throw new BonyValidationError(message);
}

function validateNonEmptyString(value: unknown, field: string, maxLength: number): asserts value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > maxLength) {
    fail(`${field} must be a non-empty string of at most ${maxLength} characters`);
  }
}

export function serializeIsoDate(value: Date | string, field: string): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) fail(`${field} must be a valid ISO timestamp`);
    return value.toISOString();
  }
  if (typeof value !== "string" || !isoDatePattern.test(value) || Number.isNaN(Date.parse(value))) {
    fail(`${field} must be an ISO timestamp with a timezone offset`);
  }
  return value;
}

function isJsonValue(value: unknown, ancestors: Set<object> = new Set()): value is JsonValue {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "object") return false;
  if (ancestors.has(value)) return false;

  const nextAncestors = new Set(ancestors);
  nextAncestors.add(value);
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      if (!Object.prototype.hasOwnProperty.call(value, index) || !isJsonValue(value[index], nextAncestors)) return false;
    }
    return true;
  }
  if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) return false;

  try {
    const record = value as Record<string, unknown>;
    return Object.keys(record).every((key) => isJsonValue(record[key], nextAncestors));
  } catch {
    return false;
  }
}

export function validateJsonPayload(value: unknown, field = "payload"): void {
  if (!isJsonValue(value)) fail(`${field} must contain only JSON values`);
}

export function validateRawEvent<TPayload>(event: RawEvent<TPayload>): void {
  const identity = event as RawEvent<TPayload> & { eventId?: unknown; idempotencyKey?: unknown };
  if (identity.eventId === undefined && identity.idempotencyKey === undefined) {
    fail("eventId or idempotencyKey is required");
  }
  if (identity.eventId !== undefined) validateNonEmptyString(identity.eventId, "eventId", 255);
  if (identity.idempotencyKey !== undefined) validateNonEmptyString(identity.idempotencyKey, "idempotencyKey", 255);

  validateNonEmptyString(event.eventName, "eventName", 255);
  validateNonEmptyString(event.eventVersion, "eventVersion", 64);
  validateNonEmptyString(event.shop?.storeId, "shop.storeId", 255);
  validateNonEmptyString(event.source, "source", 120);
  serializeIsoDate(event.occurredAt, "occurredAt");
  validateJsonPayload(event.payload);
}

function validateEmail(value: string): boolean {
  return value.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function validateShopProfileSnapshot(snapshot: ShopProfileSnapshot): void {
  if (snapshot === null || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    fail("payload must be a shop profile object");
  }
  const keys = Object.keys(snapshot);
  if (keys.length === 0) fail("Shop profile snapshot must contain at least one field");
  if (keys.some((key) => !profileFields.has(key))) fail("Shop profile snapshot contains an unsupported field");

  if (snapshot.primaryDomain !== undefined) validateNonEmptyString(snapshot.primaryDomain, "primaryDomain", 255);
  if (snapshot.contactEmail !== undefined) {
    if (typeof snapshot.contactEmail !== "string" || !validateEmail(snapshot.contactEmail)) fail("contactEmail must be a valid email address");
  }
  if (snapshot.countryCode !== undefined && (typeof snapshot.countryCode !== "string" || !/^[A-Z]{2}$/.test(snapshot.countryCode))) {
    fail("countryCode must be a two-letter uppercase code");
  }
  if (snapshot.currencyCode !== undefined && (typeof snapshot.currencyCode !== "string" || !/^[A-Z]{3}$/.test(snapshot.currencyCode))) {
    fail("currencyCode must be a three-letter uppercase code");
  }
  if (snapshot.timezone !== undefined) validateNonEmptyString(snapshot.timezone, "timezone", 100);
  if (snapshot.shopifyPlan !== undefined) validateNonEmptyString(snapshot.shopifyPlan, "shopifyPlan", 120);
  if (snapshot.shopifyPlus !== undefined && typeof snapshot.shopifyPlus !== "boolean") fail("shopifyPlus must be a boolean");
  if (snapshot.partnerDevelopment !== undefined && typeof snapshot.partnerDevelopment !== "boolean") fail("partnerDevelopment must be a boolean");
  if (snapshot.shopCreatedAt !== undefined) serializeIsoDate(snapshot.shopCreatedAt, "shopCreatedAt");
}
