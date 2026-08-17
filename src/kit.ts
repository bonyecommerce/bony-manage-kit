import { BonyConfigurationError } from "./errors";
import { createEventsClient } from "./events/client";
import type { EventsClient } from "./events/types";
import type { BonyLogger } from "./logging";
import { createShopProfileClient } from "./profile/shop-profile-snapshot";
import { createHttpClient } from "./transport/http-client";

export interface BonyKitConfig {
  endpoint: string;
  appId: string;
  bridgeSecret: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
  retry?: {
    maxAttempts?: number;
    baseDelayMs?: number;
  };
  logger?: BonyLogger;
}

export interface BonyKit {
  events: EventsClient;
  shop: {
    profileSnapshot: ReturnType<typeof createShopProfileClient>["profileSnapshot"];
  };
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) throw new BonyConfigurationError(`${field} is required`);
  return value;
}

function positiveNumber(value: number | undefined, field: string, fallback: number): number {
  const result = value ?? fallback;
  if (!Number.isFinite(result) || result <= 0) throw new BonyConfigurationError(`${field} must be a positive number`);
  return result;
}

function nonNegativeNumber(value: number | undefined, field: string, fallback: number): number {
  const result = value ?? fallback;
  if (!Number.isFinite(result) || result < 0) throw new BonyConfigurationError(`${field} must be a non-negative number`);
  return result;
}

function positiveInteger(value: number | undefined, field: string, fallback: number): number {
  const result = value ?? fallback;
  if (!Number.isSafeInteger(result) || result < 1) throw new BonyConfigurationError(`${field} must be a positive integer`);
  return result;
}

function normalizeConfig(config: BonyKitConfig) {
  const endpoint = requiredString(config.endpoint, "endpoint");
  try {
    const parsed = new URL(endpoint);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("unsupported protocol");
  } catch {
    throw new BonyConfigurationError("endpoint must be a valid http or https URL");
  }

  const appId = requiredString(config.appId, "appId");
  const bridgeSecret = requiredString(config.bridgeSecret, "bridgeSecret");
  const fetchImplementation = config.fetch ?? globalThis.fetch;
  if (typeof fetchImplementation !== "function") throw new BonyConfigurationError("fetch is unavailable; provide config.fetch");

  return {
    endpoint,
    appId,
    bridgeSecret,
    fetchImplementation,
    timeoutMs: positiveNumber(config.timeoutMs, "timeoutMs", 10_000),
    maxAttempts: positiveInteger(config.retry?.maxAttempts, "retry.maxAttempts", 3),
    baseDelayMs: nonNegativeNumber(config.retry?.baseDelayMs, "retry.baseDelayMs", 100),
    logger: config.logger,
  };
}

export function createBonyKit(config: BonyKitConfig): BonyKit {
  const normalized = normalizeConfig(config);
  const httpClient = createHttpClient(normalized);
  const events = createEventsClient(httpClient);
  const shop = createShopProfileClient(events);
  return { events, shop };
}
