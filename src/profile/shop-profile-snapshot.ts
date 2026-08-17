import { validateShopProfileSnapshot } from "../contracts/validation";
import type { EventsClient } from "../events/types";
import type { EmitResult } from "../contracts/raw-event";
import type { ShopProfileSnapshotInput } from "../contracts/shop-profile";

export function createShopProfileClient(events: EventsClient) {
  return {
    async profileSnapshot(input: ShopProfileSnapshotInput): Promise<EmitResult> {
      validateShopProfileSnapshot(input.payload);
      return events.emit({
        eventId: input.eventId,
        ...(input.idempotencyKey === undefined ? {} : { idempotencyKey: input.idempotencyKey }),
        eventName: "shop.profile.snapshot",
        eventVersion: "1",
        occurredAt: input.occurredAt,
        shop: input.shop,
        source: input.source,
        payload: input.payload,
      });
    },
  };
}
