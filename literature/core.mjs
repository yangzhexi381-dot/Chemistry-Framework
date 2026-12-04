const clean = (value) => typeof value === 'string' ? value.trim() : '';

/** Search normalization. Original source text is never modified by this helper. */
export function normalizeText(text) {
  return String(text ?? '').normalize('NFKC').toLocaleLowerCase('en-US')
    .replace(/[-‐‑‒–—―−﹣－]/g, ' ')
    .replace(/[\s\u00a0]+/g, ' ').trim();
}

export function searchPages(pages, query) {
  const needle = normalizeText(query);
  if (!needle || !Array.isArray(pages)) return [];
  const results = [];
  pages.forEach((source, index) => {
    const text = String(source ?? ''), normalized = normalizeText(text);
    let count = 0, at = 0;
    while ((at = normalized.indexOf(needle, at)) !== -1) { count++; at += Math.max(needle.length, 1); }
    if (!count) return;
    const pos = normalized.indexOf(needle);
    // Keep the snippet in original text (and thus retain subscripts/superscripts).
    // A normalized offset is only approximate when compatibility characters expand.
    const original = text;
    const approximate = Math.min(pos, Math.max(0, original.length - 1));
    const start = Math.max(0, approximate - 55), end = Math.min(original.length, approximate + needle.length + 85);
    results.push({ page: index + 1, count, snippet: `${start ? '…' : ''}${original.slice(start, end).trim()}${end < original.length ? '…' : ''}` });
  });
  return results;
}

function valuesFrom(object, keys) {
  if (!object || typeof object !== 'object') return [];
  return keys.map((key) => object[key]).filter((v) => v != null).map((v) => Array.isArray(v) ? v.join('; ') : String(v));
}
function firstUseful(...values) { return values.flat().map(clean).find(Boolean) || ''; }
function doiFrom(...values) {
  for (const raw of values.flat()) {
    const match = String(raw ?? '').match(/(?:https?:\/\/(?:dx\.)?doi\.org\/|\bdoi\s*:\s*)?(10\.\d{4,9}\/[A-Z0-9._;()/:%+-]+)/i);
    if (match) return match[1].replace(/[.,;]+$/, '');
  }
  return '';
}
function yearFrom(...values) {
  for (const value of values.flat()) {
    const text = String(value ?? '');
    const pdfDate = text.match(/D:((?:17|18|19|20|21)\d{2})/);
    if (pdfDate) return pdfDate[1];
    const match = text.match(/\b(17|18|19|20|21)\d{2}\b/);
    if (match) return match[0];
  }
  return '';
}

/** Extract only explicit, reasonably reliable PDF metadata fields. */
export function pdfMetadata(info = {}, xmp = {}, firstPageText = '', filename = '') {
  const infoTitle = valuesFrom(info, ['Title', 'title']);
  const xmpTitle = valuesFrom(xmp, ['dc:title', 'title', 'Title']);
  const infoAuthors = valuesFrom(info, ['Author', 'author', 'Authors']);
  const xmpAuthors = valuesFrom(xmp, ['dc:creator', 'creator', 'authors', 'Author']);
  const title = firstUseful(infoTitle, xmpTitle, String(filename).replace(/\.pdf$/i, ''));
  const author = firstUseful(infoAuthors, xmpAuthors);
  const authors = author.split(/\s*;\s*/).map(clean).filter(Boolean).join('; ');
  const journal = firstUseful(valuesFrom(xmp, ['prism:publicationname', 'prism:publicationName', 'journal', 'Journal']), valuesFrom(info, ['Journal', 'journal']));
  const year = yearFrom(valuesFrom(xmp, ['prism:publicationdate', 'prism:publicationDate', 'dcterms:issued']),
    valuesFrom(info, ['Year', 'year']), String(firstPageText).match(/(?:©|copyright)\s*(?:\(c\)\s*)?((?:19|20)\d{2})/i)?.[1]);
  const doi = doiFrom(valuesFrom(info, ['DOI', 'doi', 'Subject', 'Keywords']), valuesFrom(xmp, ['prism:doi', 'doi', 'DOI']), firstPageText);
  return { title, authors, journal, year, doi };
}

export async function pdfImportMetadata(pdf, firstPageText, filename) {
  const { info, metadata } = await pdf.getMetadata().catch(() => ({}));
  let xmp;
  try {
    if (metadata) xmp = Object.fromEntries(metadata);
  } catch {
    // A missing or unreadable XMP packet must not block PDF reading.
  }
  return pdfMetadata(info, xmp, firstPageText, filename);
}

const esc = (s) => clean(s).replace(/[{}]/g, (c) => c === '{' ? '\\{' : '\\}');
const authorList = (doc) => Array.isArray(doc?.authors) ? doc.authors.map(clean).filter(Boolean) : clean(doc?.authors).split(/\s*;\s*|\s*\|\s*/).filter(Boolean);
export function referenceExports(doc = {}) {
  const title = clean(doc.title), authors = authorList(doc), year = clean(doc.year), journal = clean(doc.journal), doi = clean(doc.doi);
  const keyAuthor = (authors[0] || 'unknown').replace(/[^\p{L}\p{N}]/gu, '') || 'unknown';
  const key = `${keyAuthor}${year || 'nd'}`;
  const fields = [['author', authors.join(' and ')], ['title', title], ['journal', journal], ['year', year], ['doi', doi]];
  const bibtex = `@article{${key},\n${fields.filter(([,v]) => v).map(([k,v]) => `  ${k} = {${esc(v)}}`).join(',\n')}\n}`;
  const ris = ['TY  - JOUR', ...authors.map((a) => `AU  - ${a}`), ...(title ? [`TI  - ${title}`] : []), ...(journal ? [`JO  - ${journal}`] : []), ...(year ? [`PY  - ${year}`] : []), ...(doi ? [`DO  - ${doi}`] : []), 'ER  -', ''].join('\n');
  return { bibtex, ris };
}

export function notesMarkdown(doc = {}, notes = '', annotations = [], links = []) {
  const lines = [`# ${clean(doc.title) || 'Literature note'}`, '', `- Authors: ${authorList(doc).join('; ')}`, `- Journal: ${clean(doc.journal)}`, `- Year: ${clean(doc.year)}`, `- DOI: ${clean(doc.doi)}`, `- Status: ${clean(doc.status)}`, ''];
  if (clean(notes)) lines.push('## Notes', '', clean(notes), '');
  if (Array.isArray(annotations) && annotations.length) {
    lines.push('## Annotations', '');
    for (const a of annotations) lines.push(`- Page ${a?.page ?? ''}${a?.kind ? ` (${clean(a.kind)})` : ''}: ${clean(a?.text)}${clean(a?.comment) ? ` — ${clean(a.comment)}` : ''}`);
    lines.push('');
  }
  if (Array.isArray(links) && links.length) {
    lines.push('## Linked concepts', '');
    for (const link of links) lines.push(`- Page ${link?.page ?? ''}: ${clean(link?.text)}${link?.nodeId ? ` → ${clean(link.nodeId)}` : ''}`);
    lines.push('');
  }
  return lines.join('\n').trimEnd() + '\n';
}

// Aliases are intentionally tied to canonical IDs present in data/knowledge.json.
const ALIASES = {
  'qm.hamiltonian': ['hamiltonian', 'hamiltonian operator', '哈密顿算符'],
  'qm.eigenproblem': ['eigenvalue equation', 'stationary schrodinger equation', '定态本征方程'],
  'qm.spectrum': ['energy spectrum', 'microstates', '微观能谱与态'],
  'stat.canonical': ['canonical ensemble', '正则系综', '量子正则系综'],
  'stat.partition': ['partition function', '正则配分函数'],
  'stat.weights': ['boltzmann weight', 'boltzmann weights', '玻尔兹曼权重'],
  'thermo.f_z': ['helmholtz energy and partition function'],
  'thermo.f_def': ['helmholtz free energy', 'helmholtz energy'],
  'thermo.gibbs_nonexpansion_work': ['gibbs free energy', 'gibbs energy', '吉布斯自由能'],
  'analysis.xrd_phase_assignment': ['x-ray diffraction', 'xrd', 'bragg equation', "bragg's law", '布拉格方程'],
  'kinetics.ch11.3': ['rate law', 'reaction order', '反应级数'],
  'battery.polarization': ['overpotential', 'electrode polarization', 'butler-volmer', 'tafel slope', '塔菲尔斜率'],
  'structure.c2v_symmetry': ['point group', 'molecular symmetry', '分子点群'],
  'structure.vibrational_spectra': ['vibrational spectroscopy', 'infrared spectroscopy', 'raman spectroscopy'],
  'kinetics.reaction_rate': ['reaction rate', '反应速率与动力学势垒'],
  'thermo.equilibrium_constant': ['equilibrium constant', '平衡常数'],
  'model.h2plus.frozen_1s_lcao': ['h2+', 'h₂⁺', 'lcao', 'molecular orbital', '氢分子离子'],
  'matter.n2o4': ['n2o4', 'n₂o₄', '四氧化二氮']
};
export function matchConcepts(text, nodes = []) {
  const haystack = normalizeText(text);
  if (!haystack || !Array.isArray(nodes)) return [];
  return nodes.flatMap((node) => {
    if (!node || typeof node.id !== 'string') return [];
    const aliases = ALIASES[node.id] || [];
    const candidates = [...new Set([clean(node.title), ...aliases].filter(Boolean))];
    const hit = candidates.find((term) => {
      const normalized = normalizeText(term);
      if (!normalized) return false;
      // Latin aliases require token boundaries; CJK title matching is substring based.
      if (!/[a-z0-9]/i.test(normalized)) return haystack.includes(normalized);
      const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp('(?:^|[^a-z0-9])' + escaped + '(?=$|[^a-z0-9])', 'u').test(haystack);
    });
    return hit ? [{ id: node.id, title: clean(node.title), term: hit }] : [];
  });
}
