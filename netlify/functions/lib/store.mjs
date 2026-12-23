// Netlify Blobs (production) অথবা মেমরি-স্টোর (টেস্টের জন্য: USE_MEM_STORE=1)
import { getStore } from '@netlify/blobs';

const MEM = globalThis.__memStores || (globalThis.__memStores = new Map());

function memStore(name) {
  if (!MEM.has(name)) MEM.set(name, new Map());
  const m = MEM.get(name);
  return {
    async get(key, opts) { return m.has(key) ? JSON.parse(m.get(key)) : null; },
    async setJSON(key, val, opts = {}) {
      if (opts.onlyIfNew && m.has(key)) return { modified: false };
      m.set(key, JSON.stringify(val)); return { modified: true };
    },
    async delete(key) { m.delete(key); },
    async list({ prefix = '' } = {}) {
      return { blobs: [...m.keys()].filter(k => k.startsWith(prefix)).sort().map(key => ({ key })) };
    },
  };
}

export function openStore(name) {
  if (process.env.USE_MEM_STORE === '1') return memStore(name);
  return getStore({ name, consistency: 'strong' });
}
