// Banco de dados local (IndexedDB) — tudo fica no navegador deste computador.
const DB = (() => {
  const NAME = 'portfolio-facil';
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const rq = indexedDB.open(NAME, 1);
      rq.onupgradeneeded = () => {
        const d = rq.result;
        d.createObjectStore('students', { keyPath: 'id' });
        d.createObjectStore('portfolios', { keyPath: 'id' }).createIndex('studentId', 'studentId');
        d.createObjectStore('photos', { keyPath: 'id' }).createIndex('portfolioId', 'portfolioId');
      };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      const s = t.objectStore(store);
      let out;
      Promise.resolve(fn(s)).then(v => { out = v; }).catch(rej);
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  }
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  return {
    uid,
    put: (store, obj) => tx(store, 'readwrite', s => req(s.put(obj))),
    get: (store, id) => tx(store, 'readonly', s => req(s.get(id))),
    del: (store, id) => tx(store, 'readwrite', s => req(s.delete(id))),
    all: store => tx(store, 'readonly', s => req(s.getAll())),
    byIndex: (store, idx, key) => tx(store, 'readonly', s => req(s.index(idx).getAll(key))),
    clearAll: async () => { for (const s of ['students', 'portfolios', 'photos']) await tx(s, 'readwrite', st => req(st.clear())); },
  };
})();
