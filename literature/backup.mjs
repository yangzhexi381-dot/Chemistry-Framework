import { addDocuments, fileId, librarySnapshot } from './store.mjs';

// Blob slices keep the original PDF bytes intact without a base64 round trip.
const magic = 'CF-LITERATURE/1\n';
export async function createBackup() {
  const entries = await librarySnapshot();
  const manifest = entries.map(({ document, file }) => ({ document, size: file.size }));
  return new Blob([magic, JSON.stringify(manifest), '\n', ...entries.map(entry => entry.file)],
    { type: 'application/octet-stream' });
}

function validDocument(doc) {
  const strings = ['id', 'name', 'title', 'authors', 'journal', 'year', 'doi', 'notes', 'folder', 'tags'];
  const integers = ['page', 'pages', 'rotation', 'openedAt'];
  const validOffset = key => doc[key] === undefined || Number.isFinite(doc[key]) && doc[key] >= 0;
  const validPage = entry => Number.isInteger(entry?.page) && entry.page >= 1 && entry.page <= doc.pages;
  return doc && strings.every(key => typeof doc[key] === 'string')
    && integers.every(key => Number.isSafeInteger(doc[key])) && ['scrollLeft', 'scrollTop'].every(validOffset)
    && doc.page >= 1 && doc.page <= doc.pages && [0, 90, 180, 270].includes(doc.rotation)
    && typeof doc.starred === 'boolean' && ['unread', 'reading', 'read'].includes(doc.status)
    && Array.isArray(doc.annotations) && doc.annotations.every(entry =>
      validPage(entry) && ['highlight', 'underline', 'figure'].includes(entry.kind)
      && ['id', 'text', 'comment'].every(key => typeof entry[key] === 'string')
      && Array.isArray(entry.quads) && entry.quads.length > 0 && entry.quads.every(quad =>
        Array.isArray(quad) && quad.length === 4 && quad.every(point =>
          Array.isArray(point) && point.length === 2 && point.every(Number.isFinite))))
    && Array.isArray(doc.links) && doc.links.every(entry =>
      validPage(entry) && /^[a-z0-9._-]+$/i.test(entry.nodeId) && typeof entry.text === 'string');
}

export async function restoreBackup(file) {
  const reader = file.stream().getReader();
  let offset = 0;
  let breaks = 0;
  try {
    while (breaks < 2) {
      const { value, done } = await reader.read();
      if (done) throw new Error('备份文件缺少目录。');
      for (const byte of value) {
        offset++;
        if (byte === 10 && ++breaks === 2) break;
      }
    }
  } finally {
    await reader.cancel();
  }
  const [header, body] = (await file.slice(0, offset).text()).split('\n');
  if (header + '\n' !== magic) throw new Error('备份文件版本不受支持。');
  const manifest = JSON.parse(body);
  if (!Array.isArray(manifest)) throw new Error('备份目录无效。');
  const entries = [];
  for (const { document, size } of manifest) {
    if (!validDocument(document) || !Number.isSafeInteger(size) || size < 1 || offset + size > file.size) {
      throw new Error('备份条目无效。');
    }
    const pdf = file.slice(offset, offset + size, 'application/pdf');
    if (await fileId(await pdf.arrayBuffer()) !== document.id) throw new Error('备份 PDF 校验失败。');
    entries.push({ document, file: pdf });
    offset += size;
  }
  if (offset !== file.size) throw new Error('备份文件长度不匹配。');
  return (await addDocuments(entries)) || 0;
}
