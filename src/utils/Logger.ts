/**
 * Minimal console logger with secret redaction.
 *
 * Any value that looks like a GitHub token or an Authorization header is
 * masked before it is written, so logs, CI output and reports never expose
 * credentials - even if a developer logs a full request by mistake.
 */

type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

const SECRET_PATTERNS: RegExp[] = [
  /gh[pousr]_[A-Za-z0-9]{20,}/g, // classic + OAuth + app tokens
  /github_pat_[A-Za-z0-9_]{20,}/g, // fine-grained tokens
  /(Bearer|token)\s+[A-Za-z0-9_\-.]{8,}/gi, // Authorization header values
];

export class Logger {
  constructor(private readonly scope: string) {}

  static redact(message: string): string {
    let safe = message;
    // The configured token is redacted explicitly as well, whatever its format.
    for (const configuredToken of [process.env.GITHUB_TOKEN?.trim(), process.env.CAPSTONE_GH_TOKEN?.trim()]) {
      if (configuredToken && configuredToken.length >= 8) {
        safe = safe.split(configuredToken).join('***REDACTED***');
      }
    }
    for (const pattern of SECRET_PATTERNS) {
      safe = safe.replace(pattern, '***REDACTED***');
    }
    return safe;
  }

  info(message: string): void {
    this.write('INFO', message);
  }

  warn(message: string): void {
    this.write('WARN', message);
  }

  error(message: string): void {
    this.write('ERROR', message);
  }

  debug(message: string): void {
    if (process.env.DEBUG_LOGS === 'true') {
      this.write('DEBUG', message);
    }
  }

  private write(level: LogLevel, message: string): void {
    const line = `[${new Date().toISOString()}] [${level}] [${this.scope}] ${Logger.redact(message)}`;
    if (level === 'ERROR' || level === 'WARN') {
      console.warn(line);
    } else {
      console.log(line);
    }
  }
}
