export type BonyErrorCode =
  | "configuration_error"
  | "validation_error"
  | "authentication_error"
  | "conflict_error"
  | "rate_limit_error"
  | "server_error"
  | "network_error"
  | "timeout_error"
  | "response_error";

export interface BonyErrorOptions {
  status?: number;
  eventId?: string;
  retryable?: boolean;
  cause?: unknown;
}

export class BonyError extends Error {
  readonly code: BonyErrorCode;
  readonly status: number | undefined;
  readonly eventId: string | undefined;
  readonly retryable: boolean;

  constructor(code: BonyErrorCode, message: string, options: BonyErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = "BonyError";
    this.code = code;
    this.status = options.status;
    this.eventId = options.eventId;
    this.retryable = options.retryable ?? false;
  }
}

export class BonyConfigurationError extends BonyError {
  constructor(message: string, options: BonyErrorOptions = {}) {
    super("configuration_error", message, options);
    this.name = "BonyConfigurationError";
  }
}

export class BonyValidationError extends BonyError {
  constructor(message: string, options: BonyErrorOptions = {}) {
    super("validation_error", message, options);
    this.name = "BonyValidationError";
  }
}

export class BonyAuthenticationError extends BonyError {
  constructor(message: string, options: BonyErrorOptions = {}) {
    super("authentication_error", message, options);
    this.name = "BonyAuthenticationError";
  }
}

export class BonyConflictError extends BonyError {
  constructor(message: string, options: BonyErrorOptions = {}) {
    super("conflict_error", message, options);
    this.name = "BonyConflictError";
  }
}

export class BonyRateLimitError extends BonyError {
  constructor(message: string, options: BonyErrorOptions = {}) {
    super("rate_limit_error", message, options);
    this.name = "BonyRateLimitError";
  }
}

export class BonyServerError extends BonyError {
  constructor(message: string, options: BonyErrorOptions = {}) {
    super("server_error", message, options);
    this.name = "BonyServerError";
  }
}

export class BonyNetworkError extends BonyError {
  constructor(message: string, options: BonyErrorOptions = {}) {
    super("network_error", message, options);
    this.name = "BonyNetworkError";
  }
}

export class BonyTimeoutError extends BonyError {
  constructor(message: string, options: BonyErrorOptions = {}) {
    super("timeout_error", message, options);
    this.name = "BonyTimeoutError";
  }
}

export class BonyResponseError extends BonyError {
  constructor(message: string, options: BonyErrorOptions = {}) {
    super("response_error", message, options);
    this.name = "BonyResponseError";
  }
}
