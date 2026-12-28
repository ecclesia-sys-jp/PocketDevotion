/* Functional test in Node's VM with an in-memory DOM adapter. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert/strict');
const root = path.resolve(__dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, 'data', p), 'utf8'));

class Node {
  constructor(tag = 'div') {
    this.tag = tag;
    this.children = [];
    this.textContent = '';
    this.style = { setProperty() {} };
    this.open = false;
    this.hidden = false;
    this.value = '';
    this.disabled = false;
  }
  append(...elements) { this.children.push(...elements); }
  replaceChildren() { this.children = []; this.textContent = ''; }
  setAttribute(key, value) { this[key] = value; }
  addEventListener(key, handler) { this['on'+key] = handler; }
  querySelectorAll(selector) { return selector==='details[open]' ? this.children.filter(n=>n.tag==='details'&&n.open) : []; }
  showModal() { this.open = true; }
  close() { this.open = false; }
}

const nodes = new Map();
const document = {
  getElementById(id) {
    if (!nodes.has(id)) nodes.set(id, new Node());
    return nodes.get(id);
  },
  createElement: (tag) => new Node(tag),
  documentElement: new Node(),
  querySelector: () => new Node()
};
const location = { href: 'https://test.example/?date=2026-12-24' };
const history = { pushState(_state, _unused, url) { location.href = url.href; } };
let copiedUrl;
const context = {
  navigator: {clipboard:{writeText: async url=>{copiedUrl=url;}}},
  document, window: { addEventListener() {} }, location, history, URL, URLSearchParams, Intl, Date, console,
  fetch: async (url) => ({ ok: true, json: async () => read(url.replace(/^data\//, '').split('?')[0]) })
};

(async () => {
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(root, 'app.js'), 'utf8'), context);
  await new Promise((resolve) => setTimeout(resolve, 30));
  const $ = document.getElementById.bind(document);
  const visit = (day) => { $('choose').value = day; $('choose').onchange(); };
  const year = read('manifest.json').years[0];
  const schedule = read(year.schedule);
  const dates = Object.keys(schedule).sort();

  assert.equal($('content').hidden, false);
  assert.equal($('season').textContent, '降誕前夜');
  $('next').onclick();
  assert.equal($('season').textContent, '降誕日');
  $('aboutBtn').onclick();
  assert.ok($('info').open);
  assert.equal($('aboutExtras').hidden, false);
  await $('devotionCopyUrl').onclick();
  assert.equal(copiedUrl,'https://ecclesia-sys-jp.github.io/PocketDevotion/?date=2026-12-25');
  $('closeInfo').onclick();
  $('authorsBtn').onclick();
  assert.ok($('info').open);
  assert.equal($('aboutExtras').hidden, true);
  const authors=read('authors.json'), list=$('infoBody').children.at(-1);
  assert.equal(list.children.length,Object.keys(authors).length);
  const profiles=list.children.filter(n=>n.tag==='details');
  assert.equal(profiles.length,Object.values(authors).filter(a=>a.profile||a.profileRef).length);
  assert.ok(profiles.every(n=>!n.open));
  profiles[0].open=true;profiles[0].ontoggle();
  profiles[1].open=true;profiles[1].ontoggle();
  assert.equal(profiles[0].open,false);
  assert.equal(profiles[1].open,true);
  $('closeInfo').onclick();
  assert.ok(!$('info').open);

  visit(year.start);
  assert.equal($('prev').disabled, true);
  for (const day of dates) {
    assert.equal($('choose').value, day);
    const expectedShare='https://ecclesia-sys-jp.github.io/PocketDevotion/?date='+day;
    assert.equal(new URL($('devotionLineShare').href).searchParams.get('url'),expectedShare,day);
    assert.equal(new URL($('devotionXShare').href).searchParams.get('url'),expectedShare,day);
    assert.equal($('content').hidden, false);
    assert.ok($('prayer').children[0].textContent.length, day);
    assert.ok($('meditation').children[0].textContent.length, day);
    assert.ok($('readings').children.length >= 3, day);
    assert.equal($('hymns').children[2].tag, 'a', day);
    const video = schedule[day].youtube;
    if (video) {
      const section = $('hymns').children.at(-1);
      assert.equal(section.children[1].textContent, video.title, day);
      assert.equal(section.children[2].href, video.url, day);
    }
    if (day !== year.end) $('next').onclick();
  }

  assert.equal($('choose').value, year.end);
  assert.ok($('next').disabled);
  visit('2027-01-06');
  assert.equal($('season').textContent, '公現日');
  $('next').onclick();
  assert.equal($('choose').value, '2027-01-07');
  assert.equal($('content').hidden, false);
  visit('2027-03-27');
  assert.ok($('readings').children.some((node) => node.textContent === '復活徹夜祭・使徒書と福音書'));
  visit('2027-05-30');
  assert.ok($('readings').children.some((node) => node.textContent === '関連日課'));
  assert.ok($('readings').children.some((node) => node.textContent === '準連続日課'));
  visit('2027-11-28');
  assert.equal($('content').hidden, true);
  assert.equal($('unavailable').hidden, false);
  assert.equal(new URL($('devotionLineShare').href).searchParams.get('url'),'https://ecclesia-sys-jp.github.io/PocketDevotion/');
  await $('devotionCopyUrl').onclick();
  assert.equal(copiedUrl,'https://ecclesia-sys-jp.github.io/PocketDevotion/');
  $('availableDate').onclick();
  assert.equal($('choose').value, year.end);
  assert.equal($('content').hidden, false);
  console.log(`OK: ${dates.length}日表示・既掲載日からの連続移動・復活徹夜祭・日課2系統・期間末`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
