// Small persistence layer (localStorage with in-memory fallback).
const mem = new Map();

export const store = {
  get(key, fallback = null) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); }
    catch { return mem.has(key) ? mem.get(key) : fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { mem.set(key, value); }
  },
  remove(key) { try { localStorage.removeItem(key); } catch { mem.delete(key); } },
  keys(prefix) {
    try { return Object.keys(localStorage).filter(k => k.startsWith(prefix)); } catch { return [...mem.keys()].filter(k => k.startsWith(prefix)); }
  },
};

const prefersReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const DEFAULT_SETTINGS = { sound: true, reducedMotion: prefersReduced, speed: 1, autoSkip: false };
export const settings = {
  get() { return { ...DEFAULT_SETTINGS, ...store.get('rareway:settings', {}) }; },
  set(patch) { const s = { ...settings.get(), ...patch }; store.set('rareway:settings', s); return s; },
};
