/* The unified catalog joins metadata to the existing legacy system records. */
((root) => {
  'use strict';

  const legacyIds = ['chain', 'water', 'h2plus', 'gas'];
  const gradeCodes = ['A', 'B', 'C', 'D', 'E'];
  const validText = value => typeof value === 'string' && value.trim().length > 0;
  const bilingual = value => Array.isArray(value) && value.length === 2 && value.every(validText);
  const unique = values => new Set(values).size === values.length;
  const safePath = value => validText(value) && /^(?:[a-zA-Z0-9_-]+\/)+[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)+$/.test(value);
  const validId = id => /^[a-z][a-z0-9-]*$/.test(id);

  function check(condition, issue) {
    if (!condition) throw new TypeError('Matter registry: ' + issue);
  }

  function indexed(records, expectedLength, label) {
    check(Array.isArray(records) && records.length === expectedLength, label + ' count');
    check(records.every(record => record && validText(record.id) && validId(record.id)), label + ' ID');
    check(unique(records.map(record => record.id)), label + ' duplicate ID');
    return new Map(records.map(record => [record.id, record]));
  }

  function validate(system, tags) {
    const { id, name, composition, scales, grade, model, source, tests, related } = system;
    check(
      bilingual(name) && ['verification', 'limit', 'mapping', 'assumptions', 'scope'].every(key => bilingual(system[key])),
      id + ' bilingual fields',
    );
    check(validText(composition), id + ' composition');
    check(Array.isArray(scales) && scales.length > 0 && unique(scales)
      && scales.every(scale => Number.isInteger(scale) && scale >= 0 && scale <= 4), id + ' scales');
    check(Array.isArray(system.tags) && system.tags.length > 0 && unique(system.tags)
      && system.tags.every(tag => tags.includes(tag)), id + ' tags');
    check(validText(grade) && /^A?B?C?D?E?$/.test(grade), id + ' grade');
    check(safePath(model) && model.startsWith('src/models/') && /\.(?:m?js)$/.test(model), id + ' model');
    check(safePath(source) && source.startsWith('docs/models/') && source.endsWith('.md'), id + ' source');
    check(Array.isArray(tests) && tests.length > 0 && unique(tests)
      && tests.every(path => safePath(path) && path.startsWith('tests/')), id + ' verification paths');
    check(related === undefined || (Array.isArray(related) && related.every(safePath)), id + ' related paths');
  }

  function join(manifest, legacyRegistry) {
    check(manifest?.version === 1 && legacyRegistry?.version === 1, 'unsupported schema version');
    const { tags, grades } = manifest;
    check(Array.isArray(tags) && tags.length === 12 && unique(tags)
      && tags.every(tag => validText(tag) && /^[A-Z][a-z]+$/.test(tag)), 'tag vocabulary');
    check(grades && Object.keys(grades).length === gradeCodes.length
      && gradeCodes.every(code => bilingual(grades[code])), 'grade vocabulary');

    const chapterRecords = indexed(manifest.chapters, 12, 'chapter');
    const overlayRecords = indexed(manifest.legacy, legacyIds.length, 'legacy metadata');
    const legacyRecords = indexed(legacyRegistry.systems, legacyIds.length, 'legacy system');
    const chapterNumbers = [...chapterRecords.values()].map(record => record.chapter);
    check(chapterNumbers.every(number => Number.isInteger(number) && number >= 0 && number < 12)
      && unique(chapterNumbers), 'chapter numbering');
    check(chapterRecords.get('pair')?.chapter === 3, 'two-site chapter ID');

    const chapters = [...chapterRecords.values()]
      .sort((a, b) => a.chapter - b.chapter)
      .map(record => ({
        ...record,
        route: 'odyssey.html#chapter-' + String(record.chapter).padStart(2, '0'),
      }));
    const legacy = legacyIds.map(id => {
      const original = legacyRecords.get(id);
      const overlay = overlayRecords.get(id);
      check(original && overlay && !chapterRecords.has(id), id + ' legacy join');
      check(validText(original.source) && /^[A-Z0-9_]+$/.test(original.source), id + ' legacy source');
      const { nameEn, scopeEn, assumptionsEn, verificationEn, limitEn, tags, grade, model, tests, mapping } = overlay;
      return {
        ...original,
        id,
        chapter: null,
        name: [original.name, nameEn],
        scope: [original.boundary, scopeEn],
        assumptions: [original.constraints, assumptionsEn],
        verification: [original.verification, verificationEn],
        limit: [original.limit, limitEn],
        source: 'docs/models/' + original.source + '.md',
        tags, grade, model, tests, mapping,
        route: 'index.html#system/' + id,
      };
    });
    const systems = [...chapters, ...legacy];
    systems.forEach(system => validate(system, tags));
    return systems;
  }

  let metadata = null;
  async function read(url) {
    const response = await root.fetch(url);
    if (!response.ok) throw new Error('Matter registry: ' + url + ' HTTP ' + response.status);
    return response.json();
  }

  async function load() {
    const [manifest, legacy] = await Promise.all([
      read('data/matter.v1.json'),
      read('data/systems.v1.json?v=080'),
    ]);
    const systems = join(manifest, legacy);
    metadata = manifest;
    return systems;
  }

  const api = {
    join,
    load,
    get tags() { return metadata?.tags.slice() ?? []; },
    get grades() { return Object.fromEntries(Object.entries(metadata?.grades ?? {}).map(([key, label]) => [key, label.slice()])); },
  };
  root.CFMatterRegistry = api;
  if (typeof module === 'object') module.exports = api;
})(globalThis);
