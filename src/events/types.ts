import type { EmitResult, RawEvent } from "../contracts/raw-event";

export interface EventsClient {
  emit<TPayload>(event: RawEvent<TPayload>): Promise<EmitResult>;
}
