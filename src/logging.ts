export type BonyLogValue = string | number | boolean | null | undefined;

export type BonyLogContext = Readonly<Record<string, BonyLogValue>>;

export interface BonyLogger {
  debug?(message: string, context?: BonyLogContext): void;
  info?(message: string, context?: BonyLogContext): void;
  warn?(message: string, context?: BonyLogContext): void;
  error?(message: string, context?: BonyLogContext): void;
}
