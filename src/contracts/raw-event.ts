export type JsonPrimitive = string | number | boolean | null;

export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type EventIdentity =
  | { eventId: string; idempotencyKey?: string }
  | { eventId?: string; idempotencyKey: string };

export type RawEvent<TPayload = unknown> = EventIdentity & {
  eventName: string;
  eventVersion: string;
  occurredAt: Date | string;
  shop: {
    storeId: string;
  };
  source: string;
  payload: TPayload;
};

export type EmitResult =
  | {
      status: "accepted";
      eventId: string;
      duplicate: false;
    }
  | {
      status: "duplicate";
      eventId: string;
      duplicate: true;
    };
