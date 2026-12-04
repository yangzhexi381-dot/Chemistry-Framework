// PDF.js uses URL.parse in both the window and its dedicated worker.
if (typeof URL.parse !== 'function') {
  Object.defineProperty(URL, 'parse', {
    configurable: true,
    writable: true,
    value(input, base) {
      try {
        return new URL(input, base);
      } catch {
        return null;
      }
    },
  });
}

// PDF.js iterates text and decompression streams on browsers with stream readers.
if (typeof ReadableStream.prototype[Symbol.asyncIterator] !== 'function') {
  Object.defineProperty(ReadableStream.prototype, Symbol.asyncIterator, {
    configurable: true,
    writable: true,
    value: async function* () {
      const reader = this.getReader();
      let exhausted = false;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) {
            exhausted = true;
            return;
          }
          yield value;
        }
      } finally {
        try {
          if (!exhausted) await reader.cancel();
        } finally {
          reader.releaseLock();
        }
      }
    },
  });
}
