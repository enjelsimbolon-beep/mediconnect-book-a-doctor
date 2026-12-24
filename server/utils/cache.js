// Simple in-memory cache: reduces repeated queries for the doctor list
const store = new Map();

module.exports = {
  get(key) {
    const item = store.get(key);
    if (!item || item.expires < Date.now()) return undefined;
    return item.value;
  },
  set(key, value, seconds = 30) {
    store.set(key, { value, expires: Date.now() + seconds * 1000 });
  },
  clear(key) {
    store.delete(key);
  },
};
