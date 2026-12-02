import { listDocuments } from './store.mjs';

export async function showLiteratureBacklinks(host, nodeId) {
  const links = [];
  for (const doc of await listDocuments()) {
    for (const link of doc.links || []) {
      if (link.nodeId === nodeId) links.push({ doc, link });
    }
  }
  if (!host.isConnected || !links.length) return;
  const heading = document.createElement('h4');
  heading.textContent = '已关联的本地文献';
  const list = document.createElement('ul');
  for (const { doc, link } of links) {
    const url = new URL('./index.html', import.meta.url);
    url.search = new URLSearchParams({ doc: doc.id, page: link.page });
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.textContent = doc.title + ' · 第 ' + link.page + ' 页';
    const item = document.createElement('li');
    item.append(anchor);
    list.append(item);
  }
  host.classList.add('detail-body');
  host.append(heading, list);
}
