export const APP_ENVIRONMENTS = [
  'development',
  'staging',
  'production',
] as const;

export type AppEnvironment = (typeof APP_ENVIRONMENTS)[number];

export type AppConfig = Readonly<{
  apiBaseUrl: string | null;
  enableDebugLogging: boolean;
  environment: AppEnvironment;
}>;

type EnvironmentSettings = Omit<AppConfig, 'environment'>;

/** Values inlined at bundle time from `.env.<JUJISTU_ENV>` by the Babel plugin. */
export type EnvironmentValues = Readonly<{
  API_BASE_URL?: string;
  API_DEBUG?: string;
}>;

declare const process: {
  readonly env: EnvironmentValues & {
    readonly JUJISTU_ENV?: string;
  };
};

/** Validates `JUJISTU_ENV`; throws on anything but development, staging or production so a typo fails fast. */
export function parseAppEnvironment(value: string | undefined): AppEnvironment {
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
 * Builds the typed runtime config for one environment. The API base URL must be HTTPS
 * outside development and is stripped of trailing slashes.
 */
export function createAppConfig(
  environment: AppEnvironment,
  environmentSettings: EnvironmentSettings,
): AppConfig {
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
 * Turns the raw `.env` values into settings. A missing `API_DEBUG` enables debug logging
 * everywhere except production; any value other than `true` or `false` throws.
 */
export function readEnvironmentSettings(
  environment: AppEnvironment,
  values: EnvironmentValues,
): EnvironmentSettings {
  const debug = values.API_DEBUG;

  if (debug !== undefined && debug !== 'true' && debug !== 'false') {
    throw new Error(`API_DEBUG must be "true" or "false", got "${debug}".`);
  }

  return {
    apiBaseUrl: values.API_BASE_URL || null,
    enableDebugLogging:
      debug === undefined ? environment !== 'production' : debug === 'true',
  };
}

function validateApiBaseUrl(
  environment: AppEnvironment,
  value: string | null,
): string | null {
  if (value === null) {
    return null;
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`Invalid API base URL for ${environment}.`);
  }

  const isLocalDevelopmentUrl =
    environment === 'development' &&
    ['localhost', '127.0.0.1', '10.0.2.2'].includes(url.hostname);

  if (url.protocol !== 'https:' && !isLocalDevelopmentUrl) {
    throw new Error(`API base URL for ${environment} must use HTTPS.`);
  }

  return value.replace(/\/+$/, '');
}

const environment = parseAppEnvironment(process.env.JUJISTU_ENV);

export const appConfig = createAppConfig(
  environment,
  readEnvironmentSettings(environment, {
    API_BASE_URL: process.env.API_BASE_URL,
    API_DEBUG: process.env.API_DEBUG,
  }),
);
