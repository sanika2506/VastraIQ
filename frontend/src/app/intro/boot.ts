// When storage is unavailable, prefer the finished portrait over replaying the intro.
export function firstVisit() {
  try {
    const key = "silai.intro";
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, "1");
    return true;
  } catch {
    return false;
  }
}
