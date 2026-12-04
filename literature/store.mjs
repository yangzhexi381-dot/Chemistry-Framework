const database = new Promise((resolve, reject) => {
  const request = indexedDB.open('cf-literature', 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore('documents', { keyPath: 'id' });
    request.result.createObjectStore('files');
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
  request.onblocked = () => reject(new Error('请关闭旧版文献工作台后重试。'));
});
database.catch(() => {});

async function transaction(names, mode, run) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(names, mode);
    const getStore = name => tx.objectStore(name);
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error || new Error('本地存储事务中止。'));
    try {
      run(getStore, value => { result = value; });
    } catch (error) {
      tx.abort();
      reject(error);
    }
  });
}

function read(store, key) {
  return transaction([store], 'readonly', (get, done) => {
    const request = key === undefined ? get(store).getAll() : get(store).get(key);
    request.onsuccess = () => done(request.result);
  });
}

export const listDocuments = () => read('documents');
export const readDocument = id => read('documents', id);
export const readFile = id => read('files', id);

export function addDocuments(entries) {
  return transaction(['documents', 'files'], 'readwrite', (get, done) => {
    let added = 0;
    for (const { document, file } of entries) {
      const docs = get('documents');
      const request = docs.get(document.id);
      request.onsuccess = () => {
        if (request.result) return;
        docs.add(document);
        get('files').add(file, document.id);
        done(++added);
      };
    }
  });
}

export function updateDocument(id, change) {
  return transaction(['documents'], 'readwrite', (get, done) => {
    const docs = get('documents');
    const request = docs.get(id);
    request.onsuccess = () => {
      if (!request.result) return;
      try {
        const doc = { ...request.result, ...change(request.result) };
        docs.put(doc);
        done(doc);
      } catch {
        docs.transaction.abort();
      }
    };
  });
}

export function removeDocument(id) {
  return transaction(['documents', 'files'], 'readwrite', get => {
    get('documents').delete(id);
    get('files').delete(id);
  });
}

export function librarySnapshot() {
  return transaction(['documents', 'files'], 'readonly', (get, done) => {
    const request = get('documents').getAll();
    request.onsuccess = () => {
      const entries = request.result.map(document => ({ document }));
      for (const entry of entries) {
        const fileRequest = get('files').get(entry.document.id);
        fileRequest.onsuccess = () => { entry.file = fileRequest.result; };
      }
      done(entries);
    };
  });
}

export async function fileId(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}
