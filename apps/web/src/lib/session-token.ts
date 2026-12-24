const SESSION_TOKEN_KEY = "which-christmas-session";
const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 14;

export function readSessionToken() {
  const storedToken = window.localStorage.getItem(SESSION_TOKEN_KEY);
  if (storedToken) return storedToken;
  const cookie = document.cookie.split("; ").find((entry) => entry.startsWith(`${SESSION_TOKEN_KEY}=`));
  return cookie ? decodeURIComponent(cookie.slice(SESSION_TOKEN_KEY.length + 1)) : null;
}

export function saveSessionToken(token: string) {
  window.localStorage.setItem(SESSION_TOKEN_KEY, token);
  document.cookie = `${SESSION_TOKEN_KEY}=${encodeURIComponent(token)}; path=/; max-age=${SESSION_COOKIE_MAX_AGE_SECONDS}; samesite=strict`;
}
