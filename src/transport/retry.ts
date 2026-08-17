export function retryDelayMs(baseDelayMs: number, failedAttempt: number): number {
  return baseDelayMs * (2 ** Math.max(0, failedAttempt - 1));
}

export function delay(milliseconds: number): Promise<void> {
  if (milliseconds <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
