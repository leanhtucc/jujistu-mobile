/**
 * Replaces `process.env.<KEY>` with a literal for every key in `options.values`.
 * React Native has no runtime `process.env`, so configuration is fixed at bundle time.
 * A key whose value is undefined becomes `undefined`; keys not listed stay untouched.
 */
module.exports = function inlineJujistuEnvironment({ types }, options) {
  const values = options.values;

  if (!values?.JUJISTU_ENV) {
    throw new Error('The JUJISTU Babel values.JUJISTU_ENV option is required.');
  }

  return {
    name: 'inline-jujistu-environment',
    visitor: {
      MemberExpression(memberPath) {
        const { node } = memberPath;

        if (
          node.computed ||
          !types.isIdentifier(node.property) ||
          !Object.hasOwn(values, node.property.name) ||
          !types.isMemberExpression(node.object) ||
          node.object.computed ||
          !types.isIdentifier(node.object.property, { name: 'env' }) ||
          !types.isIdentifier(node.object.object, { name: 'process' })
        ) {
          return;
        }

        const value = values[node.property.name];
        memberPath.replaceWith(
          value === undefined
            ? types.identifier('undefined')
            : types.stringLiteral(value),
        );
      },
    },
  };
};
