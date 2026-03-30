
/* eslint-disable @typescript-eslint/no-explicit-any */
export const getParams = (params: Record<string, any>) => {
  const filtered = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null)
  );
  return new URLSearchParams(filtered).toString();
};