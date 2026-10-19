export const limitFor = (normalLimit: number): number => {
  const isE2E = process.env.E2E === 'true';
  const isDevOrTest = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';

  if ((isE2E || isDevOrTest) && process.env.NODE_ENV !== 'production') {
    return 100_000;
  }
  return normalLimit;
};
