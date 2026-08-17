import {
  BonyAuthenticationError,
  BonyConflictError,
  BonyError,
  BonyNetworkError,
  BonyRateLimitError,
  BonyResponseError,
  BonyServerError,
  BonyTimeoutError,
  BonyValidationError,
} from "../errors";
import type { BonyLogger } from "../logging";
import { hmacSha256Hex } from "../signing/hmac";
import { delay, retryDelayMs } from "./retry";
import { fetchWithTimeout } from "./timeout";
import type { EmitResult } from "../contracts/raw-event";

export interface HttpClientOptions {
  endpoint: string;
  appId: string;
  bridgeSecret: string;
  fetchImplementation: typeof fetch;
  timeoutMs: number;
  maxAttempts: number;
  baseDelayMs: number;
  logger: BonyLogger | undefined;
}

interface ErrorBody {
  error?: unknown;
  eventId?: unknown;
  accepted?: unknown;
  duplicate?: unknown;
}

function parseBody(text: string): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function responseErrorBody(body: unknown): ErrorBody {
  if (body !== null && typeof body === "object" && !Array.isArray(body)) return body as ErrorBody;
  return {};
}

function responseMessage(body: ErrorBody, fallback: string): string {
  return typeof body.error === "string" && body.error.length > 0 ? body.error : fallback;
}

function errorForStatus(status: number, body: unknown): BonyError {
  const parsed = responseErrorBody(body);
  const eventId = typeof parsed.eventId === "string" ? parsed.eventId : undefined;
  const message = responseMessage(parsed, `Bony Manage returned HTTP ${status}`);
  if (status === 400 || status === 422) return new BonyValidationError(message, { status });
  if (status === 401 || status === 403 || status === 404) return new BonyAuthenticationError(message, { status });
  if (status === 409) {
    const options = eventId === undefined ? { status } : { status, eventId };
    return new BonyConflictError(message || "Event identity conflicts with existing immutable data", options);
  }
  if (status === 429) return new BonyRateLimitError(message, { status, retryable: true });
  if (status >= 500 && status <= 599) return new BonyServerError(message, { status, retryable: true });
  return new BonyResponseError(message, { status });
}

function successResult(status: number, body: unknown): EmitResult {
  const parsed = responseErrorBody(body);
  if (parsed.error !== undefined || typeof parsed.eventId !== "string" || parsed.eventId.length === 0) {
    throw new BonyResponseError("Bony Manage returned an invalid success response", { status });
  }
  const duplicate = parsed.duplicate;
  if (status === 202 && parsed.accepted === true && duplicate === false) return { status: "accepted", eventId: parsed.eventId, duplicate: false };
  if (status === 200 && parsed.accepted === true && duplicate === true) return { status: "duplicate", eventId: parsed.eventId, duplicate: true };
  throw new BonyResponseError("Bony Manage returned an unexpected ingestion response", { status });
}

function isRetryable(error: BonyError): boolean {
  return error instanceof BonyNetworkError || error instanceof BonyTimeoutError || error instanceof BonyRateLimitError || error instanceof BonyServerError;
}

function logRetry(logger: BonyLogger | undefined, error: BonyError, attempt: number, maxAttempts: number, delayMs: number): void {
  logger?.warn?.("Retrying Bony Manage request", {
    attempt,
    maxAttempts,
    delayMs,
    reason: error.code,
    status: error.status ?? null,
  });
}

function logFailure(logger: BonyLogger | undefined, error: BonyError, attempt: number): void {
  logger?.error?.("Bony Manage request failed", {
    attempt,
    reason: error.code,
    status: error.status ?? null,
  });
}

export function createHttpClient(options: HttpClientOptions) {
  const url = `${options.endpoint.replace(/\/+$/, "")}/api/v1/ingest/events`;

  return {
    async emit(body: string, idempotencyKey: string | undefined): Promise<EmitResult> {
      let lastError: BonyError | undefined;

      for (let attempt = 1; attempt <= options.maxAttempts; attempt += 1) {
        const timestamp = String(Date.now());
        let signature: string;
        try {
          signature = await hmacSha256Hex(options.bridgeSecret, `${timestamp}.${body}`);
        } catch (error) {
          const signingError = new BonyNetworkError("Unable to create the Bony Manage request signature", { cause: error });
          logFailure(options.logger, signingError, attempt);
          throw signingError;
        }

        const headers: Record<string, string> = {
          "content-type": "application/json",
          "x-app-id": options.appId,
          "x-timestamp": timestamp,
          "x-signature": signature,
        };
        if (idempotencyKey !== undefined) headers["x-idempotency-key"] = idempotencyKey;

        try {
          const response = await fetchWithTimeout(options.fetchImplementation, url, { method: "POST", headers, body }, options.timeoutMs);
          const responseText = await response.text();
          const responseBody = parseBody(responseText);
          if (response.status === 200 || response.status === 202) return successResult(response.status, responseBody);

          throw errorForStatus(response.status, responseBody);
        } catch (error) {
          const typedError = error instanceof BonyError
            ? error
            : new BonyNetworkError("Bony Manage request failed", { retryable: true, cause: error });
          lastError = typedError;
          if (!isRetryable(typedError) || attempt >= options.maxAttempts) {
            logFailure(options.logger, typedError, attempt);
            throw typedError;
          }
          const waitMs = retryDelayMs(options.baseDelayMs, attempt);
          logRetry(options.logger, typedError, attempt, options.maxAttempts, waitMs);
          await delay(waitMs);
        }
      }

      throw lastError ?? new BonyNetworkError("Bony Manage request failed", { retryable: true });
    },
  };
}
