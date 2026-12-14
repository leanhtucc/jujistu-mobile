const { transformSync } = require('@babel/core');

const inlineJujistuEnvironment = require('../scripts/babel-plugin-inline-jujistu-environment');

function transform(code, values) {
  return transformSync(code, {
    configFile: false,
    plugins: [[inlineJujistuEnvironment, { values }]],
  })?.code;
}

describe('inline JUJISTU environment Babel plugin', () => {
  it('replaces only the allowlisted environment expressions', () => {
    const code = transform(
      'const env = process.env.JUJISTU_ENV; const url = process.env.API_BASE_URL; const untouched = process.env.OTHER_VALUE;',
      { JUJISTU_ENV: 'staging', API_BASE_URL: 'https://api.example.com' },
    );

    expect(code).toContain('const env = "staging";');
    expect(code).toContain('const url = "https://api.example.com";');
    expect(code).toContain('process.env.OTHER_VALUE');
  });

  it('replaces an allowlisted key without a value by undefined', () => {
    const code = transform('const debug = process.env.API_DEBUG;', {
      JUJISTU_ENV: 'development',
      API_DEBUG: undefined,
    });

    expect(code).toContain('const debug = undefined;');
  });

  it('requires an explicit environment value', () => {
    expect(() =>
      transform('const selected = process.env.JUJISTU_ENV;', {}),
    ).toThrow('values.JUJISTU_ENV option is required');
  });
});
