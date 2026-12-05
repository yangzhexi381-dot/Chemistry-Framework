const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=(x)=>fs.readFileSync(path.join(__dirname,'..',x),'utf8');
const knowledge=JSON.parse(read('data/knowledge.json')),html=read('index.html'),js=read('src/structure-studio.js'),app=read('src/app.js'),route=read('src/curriculum.js');
const M=require('../src/models/structure-chemistry.js');
test('all seven science models are wired to the unified graph and both native modules',()=>{
 const ids=new Set(knowledge.nodes.map(n=>n.id)),edges=knowledge.relations.filter(r=>r.id.startsWith('rel.structure.'));
 assert.equal(edges.length,8);
 for(const m of M.catalog){
  assert.ok(ids.has(m.node),m.id);
  const n=knowledge.nodes.find(n=>n.id===m.node);
  assert.equal(n.model_ref,m.id);
  assert.ok(n.assumptions?.length&&n.limitations?.length&&n.sources?.length);
  assert.equal(n.review_status,'in_review');
  assert.ok(route.includes("'model.structure."+m.id+"'"));
  assert.ok(html.includes('data-structure-mode="'+m.id+'"'));
  assert.match(js,new RegExp('model\\.structure\\.'));
 }
 assert.ok(knowledge.module_paths.theory.paths.some(p=>p.node_ids.includes(M.catalog[0].node)));
 assert.ok(knowledge.module_paths.workbench.paths.some(p=>p.node_ids.includes(M.catalog[3].node)));
 for(const e of edges){assert.ok(ids.has(e.conclusion));for(const id of e.premises)assert.ok(ids.has(id));assert.ok(e.conditions?.length&&e.limitations?.length)}
});
test('UI is a scoped native integration, not a nested original app',()=>{
 assert.ok(html.includes('id="structure-studio"'));
 assert.ok(html.includes('id="theory-outline"'));
 assert.equal((html.match(/class="tab(?: active)?" data-page=/g)||[]).length,4);
 assert.match(html,/src="src\/models\/structure-chemistry\.js(?:\?[^" ]+)?"/);
 assert.match(html,/src="src\/structure-studio\.js(?:\?[^" ]+)?"/);
 assert.ok(html.includes('assets/css/structure-studio.css'));
 assert.ok(!html.includes('STRUCTURE LAB'));
 assert.ok(js.includes('root.querySelector(s)'));
 assert.ok(js.includes('IntersectionObserver'));
 assert.ok(app.includes('CFTheoryOutline.render('));
 assert.ok(app.includes('打开交互模型并调整参数'));
});

test('the native study path connects all six chapters with live lessons and existing models', () => {
 const { targetHash } = require('../src/curriculum.js');
 assert.equal(targetHash('structure'), '#structure');
 const catalog = JSON.parse(read('data/curriculum/index.json'));
 const sections = new Set(catalog.chapters.flatMap(chapter => JSON.parse(read(chapter.path)).sections.map(section => section.id)));
 const topics = knowledge.theory_outline.structure;
 assert.deepEqual(topics.map(topic => topic.chapter), [1, 2, 3, 4, 5, 6]);
 const usedModels = new Set();
 const knownModels = new Set(M.catalog.map(model => 'model.structure.' + model.id));
 for (const topic of topics) {
   assert.ok(topic.links.some(link => link.target.startsWith('sc.' + topic.chapter + '.')), topic.title);
   for (const {target, label} of topic.links) {
     assert.ok(label);
     if (target.startsWith('sc.')) assert.ok(sections.has(target), target);
     else if (target.startsWith('model.structure.')) usedModels.add(target);
     else assert.equal(target, 'model.h2plus');
   }
 }
 assert.deepEqual(usedModels, knownModels);
});

test('the teaching outline assigns every knowledge point to exactly one ordered topic', () => {
 const { groups, idFor } = require('../src/unified-map.js');
 const { targetHash } = require('../src/curriculum.js');
 const outline = knowledge.theory_outline;
 const nodeById = new Map(knowledge.nodes.map(node => [node.id, node]));
 const catalog = JSON.parse(read('data/curriculum/index.json'));
 const lessonIds = new Set(catalog.chapters.flatMap(chapter => JSON.parse(read(chapter.path)).sections.map(section => section.id)));
 assert.deepEqual(Object.keys(outline), groups.map(group => group.id));
 const seen = new Set();
 for (const [group, topics] of Object.entries(outline)) {
   assert.ok(topics.length, group);
   for (const topic of topics) {
     assert.ok(topic.title && (topic.node_ids.length || topic.links?.length), group);
     for (const id of topic.node_ids) {
       assert.equal(idFor(nodeById.get(id)), group, id);
       assert.ok(!seen.has(id), id);
       seen.add(id);
     }
     for (const {target, label} of topic.links || []) {
       const hash = targetHash(target);
       assert.ok(label && hash && (!hash.startsWith('#learn/') || lessonIds.has(target)), target);
     }
   }
 }
 assert.equal(seen.size, nodeById.size);
});
