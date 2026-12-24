// Recipe Maker. All layout measurements are in units of 300 = 1 inch.
// The card is 1650 x 2550 units (5.5 x 8.5 in).

/* ===== SETTINGS ===== */

const SPACING = 0.52;          // letter spacing: lower is tighter (0.6 matches Courier)
const TITLE_LEADING = 1.125;   // title line spacing, as a multiple of the title size

const CUT_COLOR = '#d8803d';
const CUT_WIDTH = 3;
const CUT_DASH = 'none';       // e.g. '30 20' for dashes, 'none' for solid

const TAB = {
  order: ['main', 'appetizer', 'side', 'dessert', 'cocktail', 'syrup'], // top to bottom
  x: 1537.5,      // position of the long cut line
  top: 182.376,   // where the first tab starts
  height: 390,    // height of one tab, including its curves
  gap: 0,         // space between one tab slot and the next
  depth: 112.5,   // how far a tab sticks out
  radius: 42.624, // corner rounding (at most half the depth)
  bottom: 2550    // bottom of the card
};

// The two binder holes.
const HOLES = [
  'M1340,33c10,0 16.214,7.265 16.214,16.214l0,42.573c0,10 -7.265,16.214 -16.214,16.214l-32.427,0c-8.949,0 -16.214,-7.265 -16.214,-16.214l0,-42.573c0,-8.949 7.265,-16.214 16.214,-16.214l32.427,0Z',
  'M213.252,33c8.949,0 16.214,7.265 16.214,16.214l0,42.573c0,8.949 -7.265,16.214 -16.214,16.214l-32.427,0c-8.949,0 -16.214,-7.265 -16.214,-16.214l0,-42.573c0,-8.949 7.265,-16.214 16.214,-16.214l32.427,0Z'
];

/* ===== TEXT ===== */

const $ = id => document.getElementById(id);

// Swap characters the font does not have.
function clean(s) {
  const swaps = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', '⅓': '1/3', '⅔': '2/3' };
  return [...s.replace(/(\d)(?=[½¼¾⅓⅔])/g, '$1 ')]
    .map(c => FONT[c] ? c : (swaps[c] || (/\s/.test(c) ? ' ' : '?'))).join('');
}

const measure = (s, size) => [...s].length * size * SPACING;
const fit = (s, size, width) => s ? Math.min(size, size * width / measure(clean(s), size)) : size;
const items = s => s.split(/[;\n]/).map(v => v.trim()).filter(Boolean);

function wrap(text, width, size) {
  const lines = [];
  let line = '';
  for (let word of clean(text).split(/\s+/).filter(Boolean)) {
    while (word.length > 1 && measure(word, size) > width) {
      let n = word.length - 1;
      while (n > 1 && measure(word.slice(0, n), size) > width) n--;
      if (line) { lines.push(line); line = ''; }
      lines.push(word.slice(0, n));
      word = word.slice(n);
    }
    const test = line ? `${line} ${word}` : word;
    if (line && measure(test, size) > width) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/* ===== LAYOUT ===== */

const FIELDS = ['title', 'category', 'time', 'cookware', 'preparation', 'ingredients', 'notes'];

function readForm(showHints) {
  return Object.fromEntries(FIELDS.map(f => {
    const el = $(f);
    if (!el) return [f, ''];
    const hint = el.placeholder || el.options?.[0].text || '';
    return [f, el.value.trim() || (showHints ? hint : '')];
  }));
}

// Unknown or blank categories use the first slot.
function tabTop(category) {
  const name = category.toLowerCase().replace(/s$/, '');
  return TAB.top + Math.max(0, TAB.order.indexOf(name)) * (TAB.height + TAB.gap);
}

// Returns one entry per card, listing where each line of text goes.
function build(showHints) {
  const v = readForm(showHints);
  const body = 33.333, step = 68.8806, margin = 37.5; // margin = 0.125 in

  let size = 125, title = wrap(v.title, 975, size);
  while (title.length > 2 && size > 50) { size -= 5; title = wrap(v.title, 975, size); }

  let cookSize = body, cookware;
  do {
    cookware = items(v.cookware).flatMap(s => wrap(s, 546, cookSize));
  } while (cookware.length > 6 && (cookSize -= 2) > 20);
  cookware = cookware.slice(0, 6);

  const prep = items(v.preparation).flatMap((s, i) => {
    const num = `${i + 1}. `, indent = measure(num, body);
    return wrap(s, 800 - indent, body).map((l, n) => ({ text: n ? l : num + l, indent: n ? indent : 0 }));
  });
  const ing = items(v.ingredients).flatMap(s => wrap(s, 546, body)).map(text => ({ text, indent: 0 }));
  const notes = wrap(v.notes, 780, body);

  // Everything below the title hangs from its last line.
  const lead = size * TITLE_LEADING;
  const base = 270.9 + (Math.max(title.length, 1) - 1) * lead;
  const rule = base + margin;
  const headY = rule + margin + 33;
  const listY = headY + 58;
  const maxLines = Math.max(1, Math.floor((2120 - listY) / step) + 1);

  const top = tabTop(v.category);
  const labelSize = fit(v.category, 41.667, TAB.height - 2 * TAB.radius);
  const labelY = top + (TAB.height - measure(clean(v.category), labelSize)) / 2;

  const pages = [];
  do {
    const t = [];
    const add = (str, x, y, s, rotate) => str && t.push({ str, x, y, s, rotate });

    title.forEach((l, i) => add(l, 75, 270.9 + i * lead, size));
    add(v.time, 1088.72, base, fit(v.time, 50, 410));
    add(v.category, TAB.x + 53.5, labelY, labelSize, true);

    add('Preperations', 75, headY, 50);
    add('Ingredients', 900, headY, 50);
    for (const [list, x] of [[prep, 75], [ing, 949.85]])
      list.splice(0, maxLines).forEach((l, i) => add(l.text, x + l.indent, listY + i * step, body));

    add('Notes', 75, 2187, 50);
    notes.splice(0, 4).forEach((l, i) => add(l, 75, 2257 + i * 65, body));
    add('Cookware', 900, 2187, 50);
    cookware.forEach((l, i) => add(l, 949.85, 2257 + i * 49, cookSize));

    pages.push({ t, rule, top });
  } while ((prep.length || ing.length || notes.length) && pages.length < 10);
  return pages;
}

/* ===== DRAWING ===== */

// Single-line letters, each centred in its slot.
function stroke({ str, x, y, s, rotate }) {
  const k = s / 1000, cell = s * SPACING;
  return [...clean(str)].map((c, n) => {
    const [adv, d] = FONT[c] || FONT['?'];
    const sx = adv * k > cell ? cell / adv : k;
    const left = n * cell + (cell - adv * sx) / 2;
    const out = d.replace(/(-?\d*\.?\d+)[\s,]+(-?\d*\.?\d+)/g, (_, px, py) => {
      const u = left + px * sx, v = -py * k;
      const [a, b] = rotate ? [x - v, y + u] : [x + u, y + v];
      return `${a.toFixed(2)} ${b.toFixed(2)}`;
    });
    return out && `<path d="${out}"/>`;
  }).join('');
}

// The long cut line with a tab starting at "top".
function tabPath(top) {
  const { x, height, depth, radius: r, bottom } = TAB;
  const flat = depth - 2 * r, side = height - 4 * r;
  return `M${x},0 V${top} a${r},${r} 0 0 0 ${r},${r} h${flat} a${r},${r} 0 0 1 ${r},${r} v${side} ` +
    `a${r},${r} 0 0 1 ${-r},${r} h${-flat} a${r},${r} 0 0 0 ${-r},${r} V${bottom}`;
}

// Output is 72 units per inch so Cricut reads the size correctly.
function toSVG({ t, rule, top }) {
  const cut = [...HOLES, tabPath(top)].map(d => `<path d="${d}"/>`).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="396" height="612" viewBox="0 0 396 612">' +
    '<g transform="scale(0.24)" style="fill:none;stroke-linecap:round;stroke-linejoin:round">' +
    `<g id="cut" style="stroke:${CUT_COLOR};stroke-width:${CUT_WIDTH}px;stroke-dasharray:${CUT_DASH}">${cut}</g>` +
    `<g id="draw" style="stroke:#000;stroke-width:3px">` +
    `<path d="M75,${rule}h1421.34" style="stroke-width:2.08px"/>${t.map(stroke).join('')}</g></g></svg>`;
}

/* ===== PAGE CONTROLS ===== */

let cards = [];
let recipes = [];

function render() {
  cards = build(false).map(toSVG);
  $('preview').innerHTML = build(true).map(toSVG).join('');
  $('status').textContent = cards.length > 1 ? `This recipe needs ${cards.length} cards.` : '';
}

const fileName = () =>
  $('title').value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'recipe';

function saveFile(text, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ===== SPREADSHEET ===== */

// Column names in sheet order, with the matching form field ('' = not used).
const COLUMNS = [['Recipe Name', 'title'], ['Category', 'category'], ['Cook Time', 'time'],
  ['Type', ''], ['Cookware', 'cookware'], ['Preperation', 'preparation'],
  ['Ingredients', 'ingredients'], ['Notes', 'notes']];

function parseTSV(text) {
  const [head, ...rows] = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim())
    .map(l => l.split('\t').map(v => v.trim().replace(/^"(.*)"$/, '$1').replace(/""/g, '"')));
  const lookup = Object.fromEntries(COLUMNS.map(([name, id]) => [name.toLowerCase(), id]));
  lookup.preparation = 'preparation';
  const keys = (head || []).map(h => lookup[h.toLowerCase()]);
  if (!keys.includes('title')) return [];
  return rows.map(r => Object.fromEntries(keys.map((k, i) => [k, r[i] || ''])));
}

function show(i) {
  for (const id of FIELDS) if ($(id)) $(id).value = recipes[i][id] || '';
  render();
}

// The form as one spreadsheet row, with no tabs or line breaks inside a cell.
function tsvRow() {
  return COLUMNS.map(([, id]) => {
    if (!id || !$(id)) return '';
    const isList = ['cookware', 'preparation', 'ingredients'].includes(id);
    return $(id).value.trim()
      .replace(/\s*\n\s*/g, isList ? '; ' : ' ')
      .replace(/\t/g, ' ')
      .replace(/;(\s*;)+/g, ';');
  }).join('\t');
}

/* ===== EVENTS ===== */

$('recipe-form').addEventListener('input', e => {
  if (!['file', 'picker'].includes(e.target.id)) render();
});
$('recipe-form').addEventListener('submit', e => e.preventDefault());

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

$('download-svg').addEventListener('click', () =>
  cards.forEach((svg, i) => saveFile(svg, `${fileName()}-${i + 1}.svg`, 'image/svg+xml')));

$('download-pdf').addEventListener('click', () => {
  $('preview').innerHTML = cards.join('');
  window.print();
  render();
});

$('save-tsv')?.addEventListener('click', () => {
  const header = COLUMNS.map(([name]) => name).join('\t');
  saveFile(`${header}\n${tsvRow()}\n`, `${fileName()}.tsv`, 'text/tab-separated-values');
});

$('copy-tsv')?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(tsvRow());
    $('status').textContent = 'Row copied. Paste it into the first column of an empty row.';
  } catch {
    $('status').textContent = 'Could not copy. Use Save TSV instead.';
  }
});

render();