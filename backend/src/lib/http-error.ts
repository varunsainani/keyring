// Error carrying an HTTP status and a client-safe message. The message is a
// translation key resolved by the error middleware using the request locale.
// `details` carries optional structured data (e.g. rate-limit reset, scope).
export class HttpError extends Error {
  status: number;
  publicMessage: string;
  vars?: Record<string, string | number>;
  details?: unknown;

  constructor(
    status: number,
    messageKey: string,
    opts: { vars?: Record<string, string | number>; details?: unknown } = {},
  ) {
    super(messageKey);
    this.status = status;
    this.publicMessage = messageKey;
    this.vars = opts.vars;
    this.details = opts.details;
  }
}
