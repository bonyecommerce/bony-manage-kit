import type { EmitResult } from "../contracts/raw-event";

export interface ReturnTypeOfCreateHttpClient {
  emit(body: string, idempotencyKey: string | undefined): Promise<EmitResult>;
}
