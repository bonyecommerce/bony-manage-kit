import type { EmitResult, RawEvent } from "../contracts/raw-event";
import { serializeIsoDate, validateRawEvent } from "../contracts/validation";
import type { ReturnTypeOfCreateHttpClient } from "../transport/types";

export function createEventsClient(httpClient: ReturnTypeOfCreateHttpClient) {
  return {
    async emit<TPayload>(event: RawEvent<TPayload>): Promise<EmitResult> {
      validateRawEvent(event);
      const body = serializeEvent(event);
      return httpClient.emit(body, event.idempotencyKey);
    },
  };
}

function serializeEvent<TPayload>(event: RawEvent<TPayload>): string {
  const wireEvent: Record<string, unknown> = {};
  if (event.eventId !== undefined) wireEvent.eventId = event.eventId;
  wireEvent.eventName = event.eventName;
  wireEvent.eventVersion = event.eventVersion;
  wireEvent.occurredAt = serializeIsoDate(event.occurredAt, "occurredAt");
  wireEvent.shop = { storeId: event.shop.storeId };
  wireEvent.source = event.source;
  wireEvent.payload = event.payload;
  return JSON.stringify(wireEvent);
}
