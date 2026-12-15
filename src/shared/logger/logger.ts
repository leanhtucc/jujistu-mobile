/**
 * Logger có tag dùng chung: lọc theo level theo môi trường và luôn che dữ liệu nhạy cảm trong message.
 * Cố ý không làm ở đây: gửi log lên dịch vụ ngoài, chỉ ghi ra console.
 */
import { appConfig } from '@jujistu/shared/config/appConfig';

import { redactSensitiveValues } from './redact';

export type TLogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface ILogger {
  debug(message: string, ...args: unknown[]): void;
  info(message: string, ...args: unknown[]): void;
  warn(message: string, ...args: unknown[]): void;
  error(message: string, ...args: unknown[]): void;
}

const LOG_LEVEL_PRIORITY: Record<TLogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

/**
 * Level tối thiểu được ghi, theo cấu hình môi trường.
 *
 * - Bật debug logging (mặc định ở development/staging): ghi mọi level kể cả debug.
 * - Production hoặc tắt debug logging: chỉ ghi warn trở lên.
 */
const minLevel: TLogLevel = appConfig.enableDebugLogging ? 'debug' : 'warn';

/** Cho biết level này có đạt ngưỡng `minLevel` để được ghi hay không. */
function shouldLog(level: TLogLevel): boolean {
  return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[minLevel];
}

/** Ghép tag + level vào message, sau khi che dữ liệu nhạy cảm trong message. */
function formatMessage(tag: string, level: TLogLevel, message: string): string {
  return `[${tag}] ${level.toUpperCase()}: ${redactSensitiveValues(message)}`;
}

const consoleMethods: Record<TLogLevel, (...args: unknown[]) => void> = {
  debug: console.debug,
  info: console.info,
  warn: console.warn,
  error: console.error,
};

/**
 * Tạo logger gắn tag, tuân theo cấu hình môi trường. Message luôn qua `redactSensitiveValues`
 * trước khi in; debug/info bị bỏ khi `appConfig.enableDebugLogging` là `false` (bản production).
 * Lưu ý: chỉ `message` được che, các `args` đi kèm được in nguyên.
 *
 * @example
 * ```ts
 * const log = createLogger('AuthService');
 * log.info('User signed in');
 * log.error('Token refresh failed', error);
 * ```
 */
export function createLogger(tag: string): ILogger {
  // Bỏ qua level thấp hơn ngưỡng, còn lại in ra console tương ứng
  function log(level: TLogLevel, message: string, args: unknown[]): void {
    if (!shouldLog(level)) {
      return;
    }

    const formatted = formatMessage(tag, level, message);
    consoleMethods[level](formatted, ...args);
  }

  return {
    debug: (message, ...args) => log('debug', message, args),
    info: (message, ...args) => log('info', message, args),
    warn: (message, ...args) => log('warn', message, args),
    error: (message, ...args) => log('error', message, args),
  };
}
