import './pdf-compat.mjs';
import { getDocument, GlobalWorkerOptions, TextLayer } from './vendor/pdfjs/pdf.min.mjs';

const assets = new URL('./vendor/pdfjs/', import.meta.url);
GlobalWorkerOptions.workerSrc = new URL('./pdf-worker.mjs', import.meta.url).href;

export function loadPdf(data) {
  return getDocument({
    data,
    cMapUrl: new URL('cmaps/', assets).href,
    cMapPacked: true,
    standardFontDataUrl: new URL('standard_fonts/', assets).href,
    iccUrl: new URL('iccs/', assets).href,
    wasmUrl: new URL('wasm/', assets).href,
    isEvalSupported: false,
    enableXfa: false,
  });
}

export async function pageText(pdf, number) {
  const page = await pdf.getPage(number);
  const content = await page.getTextContent();
  return content.items.map(item => item.str === undefined ? '' :
    item.str + (item.hasEOL ? '\n' : ' ')).join('').trim();
}

export async function readOutline(pdf, items = null, depth = 0) {
  const outline = items ?? await pdf.getOutline() ?? [];
  const entries = [];
  for (const item of outline) {
    try {
      const dest = typeof item.dest === 'string' ? await pdf.getDestination(item.dest) : item.dest;
      if (dest) {
        const index = Number.isInteger(dest[0]) ? dest[0] : await pdf.getPageIndex(dest[0]);
        entries.push({ title: item.title, page: index + 1, depth });
      }
    } catch {
      // An invalid or external destination supplies no local page number.
    }
    entries.push(...await readOutline(pdf, item.items || [], depth + 1));
  }
  return entries;
}

export function makePage(page, scale, rotation) {
  const viewport = page.getViewport({ scale, rotation: (page.rotate + rotation) % 360 });
  const paper = document.createElement('div');
  paper.className = 'pdf-paper';
  paper.style.width = viewport.width + 'px';
  paper.style.height = viewport.height + 'px';
  paper.style.setProperty('--total-scale-factor', scale * page.userUnit);
  paper.style.setProperty('--scale-round-x', '1px');
  paper.style.setProperty('--scale-round-y', '1px');
  const canvas = document.createElement('canvas');
  const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(12000000 / (viewport.width * viewport.height)));
  canvas.width = Math.ceil(viewport.width * ratio);
  canvas.height = Math.ceil(viewport.height * ratio);
  canvas.setAttribute('aria-label', '第 ' + page.pageNumber + ' 页 PDF 图像');
  const marks = document.createElement('div');
  marks.className = 'paper-marks';
  const text = document.createElement('div');
  text.className = 'textLayer';
  paper.append(canvas, marks, text);
  const renderer = page.render({
    canvas, viewport, transform: [ratio, 0, 0, ratio, 0, 0],
  });
  const layer = new TextLayer({
    textContentSource: page.streamTextContent({ includeMarkedContent: true }),
    container: text, viewport,
  });
  const ready = Promise.all([renderer.promise, layer.render()]);
  return { paper, text, marks, canvas, viewport, ready, cancel() {
    renderer.cancel();
    layer.cancel();
  } };
}

export function rectQuad(rect, view) {
  const bounds = view.paper.getBoundingClientRect();
  return [[rect.left, rect.top], [rect.right, rect.top], [rect.right, rect.bottom], [rect.left, rect.bottom]]
    .map(([x, y]) => view.viewport.convertToPdfPoint(x - bounds.left, y - bounds.top));
}

export function quadRect(quad, view) {
  const points = quad.map(point => view.viewport.convertToViewportPoint(...point));
  const xs = points.map(point => point[0]);
  const ys = points.map(point => point[1]);
  return { left: Math.min(...xs), top: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
}
