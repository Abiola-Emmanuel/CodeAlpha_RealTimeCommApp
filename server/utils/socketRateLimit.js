export const createLimiter = ({ max, windowMs }) => {
  let count = 0;
  let windowStartedAt = Date.now();

  return () => {
    const now = Date.now();
    if (now - windowStartedAt >= windowMs) {
      count = 0;
      windowStartedAt = now;
    }

    if (count >= max) return false;
    count += 1;
    return true;
  };
};
