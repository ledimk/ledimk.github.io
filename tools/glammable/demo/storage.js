// Nothing is kept on the visitor's device: a reload starts the demo again.
const kept = new Map();
export default {
  getItem: async (k) => kept.get(k) ?? null,
  setItem: async (k, v) => void kept.set(k, v),
  removeItem: async (k) => void kept.delete(k),
};
