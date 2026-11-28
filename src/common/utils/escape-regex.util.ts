export const escapeRegex = (value: string): string => {
  if (typeof value !== 'string') {
    throw new TypeError('escapeRegex expects a string');
  }
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};
