import {
  createAppConfig,
  parseAppEnvironment,
  readEnvironmentSettings,
} from '@jujistu/shared/config/appConfig';

describe('appConfig', () => {
  it.each(['development', 'staging', 'production'] as const)(
    'accepts the %s environment',
    environment => {
      expect(parseAppEnvironment(environment)).toBe(environment);
    },
  );

  it('rejects an unknown environment', () => {
    expect(() => parseAppEnvironment('preview')).toThrow('Invalid JUJISTU_ENV');
  });

  it('normalizes a valid HTTPS API base URL', () => {
    const config = createAppConfig('production', {
      apiBaseUrl: 'https://api.example.com/',
      enableDebugLogging: false,
    });

    expect(config.apiBaseUrl).toBe('https://api.example.com');
  });

  it('rejects insecure non-local API URLs', () => {
    expect(() =>
      createAppConfig('staging', {
        apiBaseUrl: 'http://api.example.com',
        enableDebugLogging: true,
      }),
    ).toThrow('must use HTTPS');
  });

  it('allows an HTTP Android emulator URL during development', () => {
    const config = createAppConfig('development', {
      apiBaseUrl: 'http://10.0.2.2:3000/',
      enableDebugLogging: true,
    });

    expect(config.apiBaseUrl).toBe('http://10.0.2.2:3000');
  });
});

describe('readEnvironmentSettings', () => {
  it('reads the API URL and debug flag from the .env values', () => {
    expect(
      readEnvironmentSettings('production', {
        API_BASE_URL: 'https://api.example.com',
        API_DEBUG: 'true',
      }),
    ).toEqual({
      apiBaseUrl: 'https://api.example.com',
      enableDebugLogging: true,
    });
  });

  it('returns a null URL and defaults debug logging by environment when values are missing', () => {
    expect(readEnvironmentSettings('production', {})).toEqual({
      apiBaseUrl: null,
      enableDebugLogging: false,
    });
    expect(readEnvironmentSettings('staging', {}).enableDebugLogging).toBe(
      true,
    );
  });

  it('rejects a debug flag other than true or false', () => {
    expect(() =>
      readEnvironmentSettings('development', { API_DEBUG: 'yes' }),
    ).toThrow('API_DEBUG must be "true" or "false"');
  });
});
