// Compares dotted versions numerically; a missing part counts as 0.
export const isVersionLower = (current: string, target: string): boolean => {
  const a = current.split('.').map(Number);
  const b = target.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) {
      return diff < 0;
    }
  }
  return false;
};
