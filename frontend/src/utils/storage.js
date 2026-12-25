// Browser storage can be blocked, for example in private windows. Preferences
// are then simply not remembered.
export function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The choice still applies until the page is closed.
  }
}
