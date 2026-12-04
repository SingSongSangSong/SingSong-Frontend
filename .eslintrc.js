module.exports = {
  root: true,
  extends: '@react-native',
  // The 0.88 config makes these errors; the revived code has ~200 pre-existing hits.
  // Keep them visible as warnings until the code is cleaned up (fixing deps changes behaviour).
  rules: {
    '@typescript-eslint/no-unused-vars': 'warn',
    'react-hooks/exhaustive-deps': 'warn',
  },
};
