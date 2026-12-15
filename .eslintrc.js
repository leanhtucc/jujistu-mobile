module.exports = {
  root: true,
  extends: '@react-native',
  ignorePatterns: ['.tmp/**', 'scratch/**', '.agents/**'],
  overrides: [
    {
      // Quy ước đặt tên (CONTRIBUTING.md > "Đặt tên interface và type"): interface
      // bắt đầu bằng `I`, type alias bắt đầu bằng `T`, phần sau là PascalCase.
      files: ['*.ts', '*.tsx'],
      plugins: ['@typescript-eslint'],
      rules: {
        '@typescript-eslint/naming-convention': [
          'error',
          { selector: 'interface', format: ['PascalCase'], prefix: ['I'] },
          { selector: 'typeAlias', format: ['PascalCase'], prefix: ['T'] },
        ],
      },
    },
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
