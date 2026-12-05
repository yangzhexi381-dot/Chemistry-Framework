const service = 'https://api.mymemory.translated.net/get';
const byteLength = text => new TextEncoder().encode(text).length;

export function splitForTranslation(text, limit = 480) {
  const chunks = [];
  for (const paragraph of text.trim().split(/\n\s*\n/)) {
    let buffer = '';
    for (const token of paragraph.match(/\S+|\s+/gu) || []) {
      const part = /\S/u.test(token) ? token : ' ';
      if (!buffer && part === ' ') continue;
      if (byteLength(buffer + part) <= limit) {
        buffer += part;
        continue;
      }
      if (buffer.trim()) chunks.push(buffer.trim());
      buffer = '';
      if (byteLength(part) <= limit) {
        buffer = part.trimStart();
        continue;
      }
      for (const character of part) {
        if (byteLength(buffer + character) > limit) {
          chunks.push(buffer);
          buffer = '';
        }
        buffer += character;
      }
    }
    if (buffer.trim()) chunks.push(buffer.trim());
  }
  return chunks;
}

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decodeTranslation(value) {
  return value.replace(/&(#(?:x[0-9a-f]+|\d+)|amp|lt|gt|quot|apos);/gi, (match, entity) => {
    if (!entity.startsWith('#')) return entities[entity.toLowerCase()] || match;
    const code = /^#x/i.test(entity) ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    return code <= 0x10ffff && (code < 0xd800 || code > 0xdfff) ? String.fromCodePoint(code) : match;
  });
}

export async function translateSegment(source, signal) {
  const url = new URL(service);
  url.search = new URLSearchParams({ q: source, langpair: 'en|zh-CN' });
  const request = new AbortController();
  const abort = () => request.abort();
  if (signal.aborted) abort();
  else signal.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, 15000);
  try {
    const response = await fetch(url, { signal: request.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (response.status === 429) throw new Error('在线服务限流，请稍后再试。');
    if (!response.ok) throw new Error('在线翻译暂时不可用（HTTP ' + response.status + '）。');
    const data = await response.json();
    if (Number(data.responseStatus) === 429 || data.quotaFinished === true) {
      throw new Error('已达在线服务配额，请稍后或次日再试。');
    }
    const translated = data.responseData?.translatedText;
    if (Number(data.responseStatus) !== 200 || typeof translated !== 'string' || !translated.trim()) {
      throw new Error('在线服务未返回有效译文。');
    }
    return decodeTranslation(translated);
  } catch (error) {
    if (request.signal.aborted && !signal.aborted) throw new Error('在线翻译请求超时，请重试。');
    if (error instanceof TypeError) throw new Error('暂时无法连接翻译服务，请检查网络。');
    throw error;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}
