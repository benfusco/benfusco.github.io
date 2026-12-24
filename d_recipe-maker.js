// Layout taken from recipes.svg: 1650 x 2550 units = 5.5 x 8.5 in.
const ART = "<path d=\"M1340,33c10,0 16.214,7.265 16.214,16.214l0,42.573c0,10 -7.265,16.214 -16.214,16.214l-32.427,0c-8.949,0 -16.214,-7.265 -16.214,-16.214l0,-42.573c0,-8.949 7.265,-16.214 16.214,-16.214l32.427,0Z\" style=\"fill:none;stroke:#f00;stroke-width:4.17px;\"/><path d=\"M213.252,33c8.949,0 16.214,7.265 16.214,16.214l0,42.573c0,8.949 -7.265,16.214 -16.214,16.214l-32.427,0c-8.949,0 -16.214,-7.265 -16.214,-16.214l0,-42.573c0,-8.949 7.265,-16.214 16.214,-16.214l32.427,0Z\" style=\"fill:none;stroke:#f00;stroke-width:4.17px;\"/><path d=\"M1087,562.944l409.339,1.056\" style=\"fill:none;stroke:#000;stroke-width:2.08px;stroke-linecap:butt;\"/><path d=\"M1537.5,0l0,182.376c0,11.305 4.491,22.146 12.484,30.14c7.994,7.994 18.835,12.484 30.14,12.484l27.252,0c11.305,-0 22.146,4.491 30.14,12.484c7.994,7.994 12.484,18.835 12.484,30.14l-0,252.252c0,11.305 -4.491,22.146 -12.484,30.14c-7.994,7.994 -18.835,12.484 -30.14,12.484l-27.252,0c-11.305,-0 -22.146,4.491 -30.14,12.484c-7.994,7.994 -12.484,18.835 -12.484,30.14l0,1944.876\" style=\"fill:none;stroke:#f00;stroke-width:4.17px;stroke-linecap:butt;\"/><path d=\"M75,2350l1421.339,0\" style=\"fill:none;stroke:#000;stroke-width:2.08px;stroke-linecap:butt;\"/>";
const $ = id => document.getElementById(id);
const FIELDS = ['title','category','time','cookware','preparation','ingredients','notes'];
let cards = [];


// Letter spacing: the width of each character's slot, as a share of the font size.
// Lower is tighter, higher is wider. 0.6 matches Courier.
const SPACING = 0.52;

// Side tab settings. All measurements are in layout units: 300 = 1 inch.
const TAB = {
  order: ['main', 'appetizer', 'side', 'dessert', 'cocktail'], // top to bottom
  x: 1537.5,      // position of the long cut line
  top: 182.376,   // where the first (Main) tab starts
  height: 422.75, // height of one tab, including its curves
  depth: 112.5,   // how far it sticks out
  radius: 42.624, // corner rounding (at most half the depth)
  gap: 7,         // space between one tab slot and the next
  bottom: 2550    // bottom of the card
};

// Unknown or blank categories use the first slot.
function tabTop(category) {
  const name = category.trim().toLowerCase().replace(/s$/, '');
  return TAB.top + Math.max(0, TAB.order.indexOf(name)) * (TAB.height + TAB.gap);
}

// The long cut line, with the tab drawn at the given height.
function tabPath(top) {
  const { x, height, depth, radius: r, bottom } = TAB;
  const flat = depth - 2 * r, side = height - 4 * r;
  const d = `M${x},0 V${top} a${r},${r} 0 0 0 ${r},${r} h${flat} a${r},${r} 0 0 1 ${r},${r} v${side} ` +
    `a${r},${r} 0 0 1 ${-r},${r} h${-flat} a${r},${r} 0 0 0 ${-r},${r} V${bottom}`;
return `<path d="${d}" style="fill:none;stroke:#f00;stroke-width:4.17px;stroke-dasharray:30 20;"/>`;
}

// Swap characters the font does not have.
function clean(s) {
  const swaps = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', '⅓': '1/3', '⅔': '2/3' };
  return [...s.replace(/(\d)(?=[½¼¾⅓⅔])/g, '$1 ')]
    .map(c => FONT[c] ? c : (swaps[c] || (/\s/.test(c) ? ' ' : '?'))).join('');
}

// Width of a line: every character gets the same slot.
const measure = (s, size) => [...s].length * size * SPACING;

function wrap(text, width, size) {
  const lines = [];
  let line = '';
  for (let word of clean(text).split(/\s+/).filter(Boolean)) {
    while (word.length > 1 && measure(word, size) > width) {
      let n = word.length - 1;
      while (n > 1 && measure(word.slice(0, n), size) > width) n--;
      if (line) { lines.push(line); line = ''; }
      lines.push(word.slice(0, n)); word = word.slice(n);
    }
    const test = line ? `${line} ${word}` : word;
    if (line && measure(test, size) > width) { lines.push(line); line = word; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}
const items = s => s.split(/[;\n]/).map(v => v.trim()).filter(Boolean);
const fit = (s, size, width) => s ? Math.min(size, size * width / measure(clean(s), size)) : size;

function build(showHints) {
  const v = Object.fromEntries(FIELDS.map(f => {
    const el = $(f);
    if (!el) return [f, ''];
    const hint = el.placeholder || el.options?.[0].text || '';
    return [f, el.value.trim() || (showHints ? hint : '')];
  }));

  let size = 125, title = wrap(v.title, 975, size);
  while (title.length > 2 && size > 50) { size -= 5; title = wrap(v.title, 975, size); }

  // Cookware: beside Notes, shrunk if needed to fit 6 lines.
  let cookSize = 33.333, cookware;
  do {
    cookware = items(v.cookware).flatMap(s => wrap(s, 546, cookSize));
  } while (cookware.length > 6 && (cookSize -= 2) > 20);
  cookware = cookware.slice(0, 6);

  // Each step keeps its number; wrapped lines are indented to match.
  const prep = items(v.preparation).flatMap((s, i) => {
    const num = `${i + 1}. `, indent = measure(num, 33.333);
    return wrap(s, 800 - indent, 33.333).map((l, n) => ({ text: n ? l : num + l, indent: n ? indent : 0 }));
  });
  const ing = items(v.ingredients).flatMap(s => wrap(s, 546, 33.333)).map(text => ({ text, indent: 0 }));
  const notes = wrap(v.notes, 780, 33.333);

  // 0.125 in = 37.5 units. Everything below the title hangs from its last line.
  const gap = 37.5, step = 68.8806;
  // Cook time shares the title's bottom line.
  const lead = size * 1.125;
  const base = 270.9 + (Math.max(title.length, 1) - 1) * lead;
  const rule = base + gap;
  const headY = rule + gap + 33;  // 33 = height of a heading's capital letters
  const fitLines = start => Math.max(1, Math.floor((2120 - start) / step) + 1);

  // Centre the category label on its tab, shrinking long names to fit.
  const top = tabTop(v.category);
  const labelSize = fit(v.category, 41.667, TAB.height - 2 * TAB.radius);
  const labelY = top + (TAB.height - measure(clean(v.category), labelSize)) / 2;

  const pages = [];
  do {
    const t = [];
    const add = (str, x, y, s, bold, rotate) => str && t.push({ str, x, y, s, bold, rotate });
    title.forEach((l, i) => add(l, 75, 270.9 + i * lead, size, true));
    add(v.time, 1088.72, base, fit(v.time, 50, 410), true);
    add(v.category, TAB.x + 53.5, labelY, labelSize, true, true);
    add('Preperations', 75, headY, 50, true);
    add('Ingredients', 900, headY, 50, true);
    add('Notes', 75, 2187, 50, true);
    add('Cookware', 900, 2187, 50, true);
    cookware.forEach((l, i) => add(l, 949.851046, 2257 + i * 49, cookSize, false));
    for (const [list, x, start] of [[prep, 75, headY + 58], [ing, 949.851046, headY + 58]])
      list.splice(0, fitLines(start)).forEach((l, i) => add(l.text, x + l.indent, start + i * step, 33.333, false));
    notes.splice(0, 4).forEach((l, i) => add(l, 75, 2257 + i * 65, 33.333, false));
    pages.push({ t, rule, top });
  } while ((prep.length || ing.length || notes.length) && pages.length < 10);
  return pages;
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// The SVG is 396 x 612 units (72 per inch). The layout is drawn at 300 per inch and scaled down.
const wrapSVG = body => '<svg xmlns="http://www.w3.org/2000/svg" width="396" height="612" viewBox="0 0 396 612" ' +
  'style="fill-rule:evenodd;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5">' +
  '<g transform="scale(0.24)">' + body + '</g></svg>';

// Single-line letters, each centred in its slot.
function stroke(o) {
  const k = o.s / 1000, cell = o.s * SPACING;
  return [...clean(o.str)].map((c, n) => {
    const [adv, d] = FONT[c] || FONT['?'];
    const sx = adv * k > cell ? cell / adv : k; // narrow any letter wider than its slot
    const left = n * cell + (cell - adv * sx) / 2;
    const out = d.replace(/(-?\d*\.?\d+)[\s,]+(-?\d*\.?\d+)/g, (_, px, py) => {
      const u = left + px * sx, v = -py * k;
      const [x, y] = o.rotate ? [o.x - v, o.y + u] : [o.x + u, o.y + v];
      return `${x.toFixed(2)} ${y.toFixed(2)}`;
    });
    return out && `<path d="${out}"/>`;
  }).join('');
}
const plotSVG = ({ t, rule, top }) => {
  // Red paths are cut lines: the two holes from ART, plus the tab line built above.
  const holes = ART.match(/<path[^>]*\/>/g)
    .filter(p => p.includes('stroke:#f00') && !p.includes('M1537.5')).join('');
  const line = `<path d="M75,${rule.toFixed(3)}l1421.339,0" style="fill:none;stroke:#000;stroke-width:2.08px;"/>`;
  return wrapSVG(`<g id="cut" style="stroke-dasharray:30 20">${(holes + tabPath(top)).replaceAll('stroke:#f00', 'stroke:#6BACD8')}</g>` +
    `<g style="fill:none;stroke:#000;stroke-width:3px">${t.map(stroke).join('')}</g></g>`);
};

function render() {
  cards = build(false).map(plotSVG);
  $('preview').innerHTML = build(true).map(plotSVG).join('');
  $('status').textContent = cards.length > 1 ? `This recipe needs ${cards.length} cards.` : '';
}

const fileName = () => $('title').value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'recipe';
function download(list, suffix) {
  list.forEach((svg, i) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    a.download = `${fileName()}${suffix}-${i + 1}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}
$('download-svg').addEventListener('click', () => download(cards, ''));
$('download-pdf').addEventListener('click', () => {
  $('preview').innerHTML = cards.join('');
  window.print();
  render();
});

// Spreadsheet column name -> form field. "Preperation" matches the sheet's spelling.
const COLUMNS = { 'recipe name': 'title', category: 'category', 'cook time': 'time',
  cookware: 'cookware', preperation: 'preparation', preparation: 'preparation',
  ingredients: 'ingredients', notes: 'notes' };
let recipes = [];

function parseTSV(text) {
  const [head, ...rows] = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim())
    .map(l => l.split('\t').map(v => v.trim().replace(/^"(.*)"$/, '$1').replace(/""/g, '"')));
  const keys = (head || []).map(h => COLUMNS[h.toLowerCase()]);
  if (!keys.includes('title')) return [];
  return rows.map(r => Object.fromEntries(keys.map((k, i) => [k, r[i] || ''])));
}

function show(i) {
  for (const id of new Set(Object.values(COLUMNS))) if ($(id)) $(id).value = recipes[i][id] || '';
  render();
}

$('file').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  recipes = parseTSV(await file.text());
  if (!recipes.length) {
    $('status').textContent = 'No recipes found. The first row needs a "Recipe Name" column, separated by tabs.';
    return;
  }
  $('picker').replaceChildren(...recipes.map((r, i) => new Option(r.title, i)));
  $('picker').disabled = false;
  show(0);
});
$('picker').addEventListener('change', e => show(e.target.value));

$('recipe-form').addEventListener('input', e => {
  if (!['file', 'picker'].includes(e.target.id)) render();
});
$('recipe-form').addEventListener('submit', e => e.preventDefault());
render();