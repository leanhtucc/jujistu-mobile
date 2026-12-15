/**
 * Cấu hình runtime có kiểu: đọc `JUJISTU_ENV` và `.env.<env>` một lần lúc nạp module rồi export `appConfig`.
 * Cố ý không làm ở đây: gọi API hay ghi log (xem `shared/services/api` và `shared/logger`).
 */
export const APP_ENVIRONMENTS = [
  'development',
  'staging',
  'production',
] as const;

export type TAppEnvironment = (typeof APP_ENVIRONMENTS)[number];

export type TAppConfig = Readonly<{
  apiBaseUrl: string | null;
  enableDebugLogging: boolean;
  environment: TAppEnvironment;
}>;

type TEnvironmentSettings = Omit<TAppConfig, 'environment'>;

/** Giá trị được Babel plugin inline lúc bundle từ `.env.<JUJISTU_ENV>`. */
export type TEnvironmentValues = Readonly<{
  API_BASE_URL?: string;
  API_DEBUG?: string;
}>;

declare const process: {
  readonly env: TEnvironmentValues & {
    readonly JUJISTU_ENV?: string;
  };
};

/** Kiểm tra `JUJISTU_ENV`; ném lỗi nếu khác development/staging/production để gõ sai là lỗi ngay khi khởi động. */
export function parseAppEnvironment(
  value: string | undefined,
): TAppEnvironment {
  switch (value) {
    case 'development':
    case 'staging':
    case 'production':
      return value;
  }

  throw new Error(
    `Invalid JUJISTU_ENV "${String(
      value,
    )}". Expected one of: ${APP_ENVIRONMENTS.join(', ')}.`,
  );
}

/**
 * Dựng `TAppConfig` có kiểu cho một môi trường; API base URL được kiểm tra và bỏ dấu `/` ở cuối
 * (xem `validateApiBaseUrl`).
 */
export function createAppConfig(
  environment: TAppEnvironment,
  environmentSettings: TEnvironmentSettings,
): TAppConfig {
  // Chuẩn hoá base URL trước, rồi đóng băng config để không ai sửa được lúc runtime
  const apiBaseUrl = validateApiBaseUrl(
    environment,
    environmentSettings.apiBaseUrl,
  );

  return Object.freeze({
    ...environmentSettings,
    apiBaseUrl,
    environment,
  });
}

/**
 * Đổi giá trị `.env` thô thành settings. Thiếu `API_DEBUG` thì bật debug logging ở mọi môi trường
 * trừ production; giá trị khác `true`/`false` sẽ ném lỗi.
 */
export function readEnvironmentSettings(
  environment: TAppEnvironment,
  values: TEnvironmentValues,
): TEnvironmentSettings {
  // API_DEBUG chỉ nhận chuỗi "true"/"false"; giá trị lạ là lỗi cấu hình
  const debug = values.API_DEBUG;

  if (debug !== undefined && debug !== 'true' && debug !== 'false') {
    throw new Error(`API_DEBUG must be "true" or "false", got "${debug}".`);
  }

  // Chuỗi rỗng coi như chưa cấu hình URL (null); debug mặc định tắt ở production
  return {
    apiBaseUrl: values.API_BASE_URL || null,
    enableDebugLogging:
      debug === undefined ? environment !== 'production' : debug === 'true',
  };
}

/**
 * Kiểm tra API base URL: phải parse được và dùng HTTPS, riêng development được dùng http với host local.
 * Trả về URL đã bỏ dấu `/` ở cuối, hoặc null nếu chưa cấu hình.
 */
function validateApiBaseUrl(
  environment: TAppEnvironment,
  value: string | null,
): string | null {
  if (value === null) {
    return null;
  }

  // Parse URL; chuỗi sai định dạng ném lỗi ngay
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`Invalid API base URL for ${environment}.`);
  }

  // 10.0.2.2 là địa chỉ máy host nhìn từ Android emulator
  const isLocalDevelopmentUrl =
    environment === 'development' &&
    ['localhost', '127.0.0.1', '10.0.2.2'].includes(url.hostname);

  if (url.protocol !== 'https:' && !isLocalDevelopmentUrl) {
    throw new Error(`API base URL for ${environment} must use HTTPS.`);
  }

  return value.replace(/\/+$/, '');
}

// Khởi tạo config singleton một lần khi nạp module
const environment = parseAppEnvironment(process.env.JUJISTU_ENV);

export const appConfig = createAppConfig(
  environment,
  readEnvironmentSettings(environment, {
    API_BASE_URL: process.env.API_BASE_URL,
    API_DEBUG: process.env.API_DEBUG,
  }),
);
