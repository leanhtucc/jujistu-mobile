module.exports = {
  root: true,
  extends: '@react-native',
  ignorePatterns: ['.tmp/**', 'scratch/**', '.agents/**'],
  overrides: [
    {
      // Chuẩn comment (CONTRIBUTING.md > "Code comments"): hook, service và
      // component export phải có JSDoc. Để mức error vì code hiện tại đã có đủ.
      files: [
        'src/features/**/{hooks,services,screens,components}/*.{ts,tsx}',
        'src/shared/**/*.{ts,tsx}',
      ],
      excludedFiles: ['**/glyphs/**', '**/*.types.ts'],
      plugins: ['jsdoc'],
      rules: {
        'jsdoc/require-jsdoc': [
          'error',
          {
            publicOnly: true,
            require: {
              FunctionDeclaration: true,
              ArrowFunctionExpression: false,
            },
          },
        ],
      },
    },
  ],
};
