// The visitor's own GitHub login, kept in this browser once they unwrap theirs, so the
// landing can send them straight to a comparison. Only a public username, nothing else.

const KEY = "gc-wrapped-me";

export function getMe(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setMe(login: string) {
  try {
    localStorage.setItem(KEY, login.toLowerCase());
  } catch {
    // Private mode: the landing just asks again.
  }
}
