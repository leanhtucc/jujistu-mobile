const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');

const supportedEnvironments = ['development', 'staging', 'production'];

/** Keys read from the .env file and inlined into the bundle. Nothing else is exposed. */
const envFileKeys = ['API_BASE_URL', 'API_DEBUG'];

/**
 * Jest reads the committed `.env.example` so tests do not depend on a developer's
 * local file. Metro and other tools read `.env.<JUJISTU_ENV>`.
 */
function envFilePath(environment, isTest) {
  return path.join(__dirname, isTest ? '.env.example' : `.env.${environment}`);
}

function readEnvFile(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null;
}

module.exports = api => {
  const isTest = api.env('test');
  const isMetro = api.caller(caller => caller?.name === 'metro');
  const environment = process.env.JUJISTU_ENV ?? 'development';

  if (!supportedEnvironments.includes(environment)) {
    throw new Error(
      `Invalid JUJISTU_ENV "${environment}". Expected one of: ${supportedEnvironments.join(
        ', ',
      )}.`,
    );
  }

  const filePath = envFilePath(environment, isTest);
  const fileContent = readEnvFile(filePath);

  api.cache.using(
    () => `${environment}-${isTest ? 'test' : 'app'}-${readEnvFile(filePath)}`,
  );

  const fileValues = fileContent === null ? {} : parseEnv(fileContent);

  if (isMetro && !fileValues.API_BASE_URL) {
    const fileName = path.basename(filePath);
    throw new Error(
      fileContent === null
        ? `Missing ${fileName}. Copy .env.example to ${fileName} and set API_BASE_URL.`
        : `API_BASE_URL is empty in ${fileName}.`,
    );
  }

  const values = { JUJISTU_ENV: environment };
  for (const key of envFileKeys) {
    values[key] = fileValues[key] === '' ? undefined : fileValues[key];
  }

  return {
    presets: [
      [
        'module:@react-native/babel-preset',
        isTest ? {} : { jsxImportSource: 'nativewind' },
      ],
      ...(isTest ? [] : ['nativewind/babel']),
    ],
    plugins: [
      ['./scripts/babel-plugin-inline-jujistu-environment.js', { values }],
    ],
  };
};
