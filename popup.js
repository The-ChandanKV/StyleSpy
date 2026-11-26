'use strict';

const get = id => document.getElementById(id);
const tabs = [...document.querySelectorAll('[role="tab"]')];
const themeQuery = matchMedia('(prefers-color-scheme: dark)');
const dialog = get('kit-dialog');
const nameInput = get('kit-name');
const number = new Intl.NumberFormat();
let scanResult = null;
let savedKits = [];
let openKit = null;
let dialogAction = null;
let scanning = false;
let storageReady = false;
let saving = false;
let activeTab = 'colours';
let toastTimer;

function create(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function button(className, label, action) {
  const element = create('button', className, label);
  element.type = 'button';
  element.addEventListener('click', action);
  return element;
}

function notify(message) {
  const toast = get('toast');
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('visible');
  toastTimer = setTimeout(() => {
    toast.classList.remove('visible');
    toast.textContent = '';
  }, 2100);
}

async function copy(value, message) {
  try {
    await navigator.clipboard.writeText(value);
    notify(message);
  } catch {
    notify('Clipboard unavailable. Try again with StyleSpy focused.');
  }
}

function resultInView() {
  return activeTab === 'kits' ? null : openKit || scanResult;
}

function hasStyles(result) {
  return Boolean(result && (result.colours.length || result.typography.length));
}

function updateActions() {
  const canExport = !scanning && hasStyles(resultInView());
  get('save').disabled = !canExport || Boolean(openKit) || !storageReady;
  get('copy-css').disabled = !canExport;
  get('download').disabled = !canExport;
}

function selectTab(id, focus = false) {
  activeTab = id;
  for (const tab of tabs) {
    const panel = get(tab.getAttribute('aria-controls'));
    const selected = panel.id === id;
    tab.setAttribute('aria-selected', selected);
    tab.tabIndex = selected ? 0 : -1;
    panel.hidden = !selected;
    if (selected && focus) tab.focus();
  }
  get('results').scrollTop = 0;
  updateActions();
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => selectTab(tab.getAttribute('aria-controls')));
  tab.addEventListener('keydown', event => {
    const destinations = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    selectTab(tabs[destinations[event.key]].getAttribute('aria-controls'), true);
  });
}

function empty(panel, title, description) {
  const card = create('div', 'empty');
  card.append(create('h2', '', title), create('p', '', description));
  panel.replaceChildren(card);
}

function sectionHeading(title, detail) {
  const heading = create('div', 'section-heading');
  heading.append(create('h2', '', title), create('p', '', detail));
  return heading;
}

function countLabel(count, unit) {
  return number.format(count) + ' ' + unit + (count === 1 ? '' : 's');
}

function renderColours(result) {
  const panel = get('colours');
  if (!result?.colours.length) {
    empty(panel, result ? 'No colours found' : 'No colours yet',
      result ? 'This page has no visible solid colours in the scan.' : 'Scan the website to build its colour palette.');
    return;
  }
  const grid = create('div', 'grid');
  for (const { hex, percentage, roles } of result.colours) {
    const share = percentage < 0.1 ? '<0.1%' : percentage.toFixed(1) + '%';
    const swatch = button('swatch', '', () => copy(hex, hex + ' copied'));
    const usage = Object.entries(roles).filter(([, count]) => count)
      .map(([role, count]) => role + ' ' + number.format(count)).join(', ');
    swatch.title = 'Copy ' + hex + ' · ' + usage;
    swatch.setAttribute('aria-label', 'Copy ' + hex + ', ' + share + ' usage. ' + usage);
    const chip = create('span', 'chip');
    chip.style.backgroundColor = hex;
    const meta = create('span', 'swatch-meta');
    meta.append(create('span', 'hex', hex), create('span', 'share', share));
    swatch.append(chip, meta);
    grid.append(swatch);
  }
  panel.replaceChildren(sectionHeading('Colour palette', countLabel(result.colours.length, 'colour') + ' · by usage'), grid);
}

function renderTypography(result) {
  const panel = get('typography');
  if (!result?.typography.length) {
    empty(panel, result ? 'No typography found' : 'No typography yet',
      result ? 'This page has no visible text in the scan.' : 'Scan the website to capture font families, sizes and weights.');
    return;
  }
  const list = create('div', 'stack');
  for (const { family, size, weight, count } of result.typography) {
    const card = create('article', 'card');
    const sample = create('p', 'sample', 'Aa Bb Cc 012');
    sample.setAttribute('aria-hidden', 'true');
    sample.style.fontFamily = family;
    sample.style.fontWeight = weight;
    const properties = create('div', 'properties');
    for (const [label, value] of [['Family', family], ['Size', size], ['Weight', weight]]) {
      const property = button('property', '', () => copy(value, label + ' copied'));
      property.title = 'Copy ' + label.toLowerCase();
      property.setAttribute('aria-label', 'Copy ' + label.toLowerCase() + ' ' + value);
      property.append(create('span', '', label), document.createTextNode(value));
      properties.append(property);
    }
    card.append(sample, create('p', 'type-count', countLabel(count, 'use')), properties);
    list.append(card);
  }
  panel.replaceChildren(sectionHeading('Text styles', countLabel(result.typography.length, 'combination')), list);
}

function renderResults() {
  const result = openKit || scanResult;
  get('source-label').textContent = openKit ? 'SAVED KIT' : 'CURRENT WEBSITE';
  get('source-name').textContent = openKit?.name || result?.source || 'Ready to inspect';
  get('source-detail').textContent = result
    ? (openKit ? result.source + ' · ' : '') + countLabel(result.visibleElements, 'visible element')
    : 'Scan this tab to capture its design.';
  renderColours(result);
  renderTypography(result);
  updateActions();
}

function renderKits() {
  const panel = get('kits');
  if (!storageReady) {
    empty(panel, 'Saved kits unavailable', 'StyleSpy could not read Chrome’s local storage.');
    return;
  }
  if (!savedKits.length) {
    empty(panel, 'No saved kits', 'Scan a website and select Save kit to keep its design.');
    return;
  }
  const list = create('div', 'stack');
  for (const kit of savedKits) {
    const card = create('article', 'card');
    const actions = create('div', 'kit-actions');
    actions.append(
      button('secondary', 'View', () => {
        openKit = kit;
        renderResults();
        selectTab(kit.colours.length ? 'colours' : 'typography', true);
      }),
      button('secondary', 'Rename', () => editKit('rename', kit)),
      button('secondary danger', 'Delete', () => editKit('delete', kit))
    );
    card.append(create('strong', 'kit-name', kit.name),
      create('p', 'kit-meta', kit.source + ' · ' + countLabel(kit.colours.length, 'colour') + ' · ' +
        countLabel(kit.typography.length, 'text style')),
      actions);
    list.append(card);
  }
  panel.replaceChildren(sectionHeading('Saved locally', countLabel(savedKits.length, 'kit')), list);
}

async function scan() {
  if (scanning) return;
  scanning = true;
  const scanButton = get('scan');
  const label = scanButton.querySelector('span');
  const error = get('scan-error');
  scanButton.disabled = true;
  label.textContent = 'Scanning…';
  error.hidden = true;
  openKit = null;
  scanResult = null;
  renderResults();
  selectTab('colours');
  get('results').setAttribute('aria-busy', 'true');
  empty(get('colours'), 'Scanning this page…', 'Reading visible colours and text styles.');
  empty(get('typography'), 'Scanning this page…', 'Reading visible colours and text styles.');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^(https?:|file:)/.test(tab.url || '') ||
        /^https:\/\/(chromewebstore\.google\.com\/|chrome\.google\.com\/webstore(?:\/|$))/.test(tab.url)) {
      error.textContent = 'Chrome prevents inspection on this page. Open a regular website and try again.';
      error.hidden = false;
      return;
    }
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    if (!result?.colours || !result?.typography) throw new Error('Scan did not return styles.');
    const url = new URL(tab.url);
    scanResult = { ...result, source: url.hostname || 'Local file' };
  } catch (failure) {
    error.textContent = /cannot access|permission|restricted/i.test(failure.message)
      ? 'Chrome blocked access to this page. For a local file, enable file URL access in extension Details.'
      : 'This page could not be scanned. Reload it and try again.';
    error.hidden = false;
  } finally {
    scanning = false;
    scanButton.disabled = false;
    label.textContent = 'Scan Website';
    get('results').removeAttribute('aria-busy');
    renderResults();
  }
}

function editKit(action, kit) {
  dialogAction = { action, kit };
  const deleting = action === 'delete';
  get('dialog-title').textContent = { save: 'Save design kit', rename: 'Rename kit', delete: 'Delete kit?' }[action];
  get('dialog-description').hidden = !deleting;
  get('dialog-description').textContent = deleting ? '“' + kit.name + '” will be removed from this Chrome profile.' : '';
  get('name-field').hidden = deleting;
  get('dialog-error').hidden = true;
  nameInput.value = deleting ? '' : kit.name || kit.source;
  get('confirm').textContent = { save: 'Save kit', rename: 'Rename', delete: 'Delete kit' }[action];
  dialog.showModal();
  if (deleting) get('cancel').focus();
  else nameInput.select();
}

get('kit-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (saving) return;
  const { action, kit } = dialogAction;
  const name = nameInput.value.trim();
  const error = get('dialog-error');
  if (action !== 'delete' && !name) {
    error.textContent = 'Enter a kit name.';
    error.hidden = false;
    nameInput.focus();
    return;
  }

  saving = true;
  get('confirm').disabled = get('cancel').disabled = true;
  try {
    if (action === 'save') {
      await chrome.storage.local.set({ ['kit:' + crypto.randomUUID()]: { ...kit, name, savedAt: Date.now() } });
    } else if (action === 'rename') {
      const { id, ...data } = kit;
      await chrome.storage.local.set({ [id]: { ...data, name } });
    } else {
      await chrome.storage.local.remove(kit.id);
    }
    if (openKit?.id === kit.id && kit.id) {
      openKit = action === 'delete' ? null : { ...kit, name };
      renderResults();
    }
    dialog.close();
    selectTab('kits', true);
    notify({ save: 'Kit saved', rename: 'Kit renamed', delete: 'Kit deleted' }[action]);
  } catch {
    error.textContent = 'Chrome could not update local storage. Try again.';
    error.hidden = false;
  } finally {
    saving = false;
    get('confirm').disabled = get('cancel').disabled = false;
  }
});

function makeCSS(result) {
  const declarations = result.colours.map(({ hex }, index) => '  --colour-' + (index + 1) + ': ' + hex + ';');
  for (const [index, { family, size, weight }] of result.typography.entries()) {
    const suffix = '-' + (index + 1) + ': ';
    declarations.push('  --font-family' + suffix + family + ';', '  --font-size' + suffix + size + ';',
      '  --font-weight' + suffix + weight + ';');
  }
  return ':root {\n' + declarations.join('\n') + '\n}\n';
}

function downloadCSS(result) {
  const filename = (result.name || result.source).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const link = create('a');
  link.href = URL.createObjectURL(new Blob([makeCSS(result)], { type: 'text/css' }));
  link.download = (filename || 'stylespy') + '-tokens.css';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  notify('CSS download started');
}

function syncTheme() {
  get('theme').setAttribute('aria-pressed', document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : themeQuery.matches);
}

get('theme').addEventListener('click', async () => {
  const theme = get('theme').getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  syncTheme();
  try {
    await chrome.storage.local.set({ theme });
  } catch {
    notify('Theme changed. Chrome could not save the preference.');
  }
});
themeQuery.addEventListener('change', syncTheme);
get('scan').addEventListener('click', scan);
get('save').addEventListener('click', () => editKit('save', scanResult));
get('copy-css').addEventListener('click', () => copy(makeCSS(resultInView()), 'CSS copied'));
get('download').addEventListener('click', () => downloadCSS(resultInView()));
get('cancel').addEventListener('click', () => dialog.close());
dialog.addEventListener('cancel', event => { if (saving) event.preventDefault(); });

const kits = new Map();
function updateKits() {
  savedKits = [...kits.values()].sort((a, b) => b.savedAt - a.savedAt || a.id.localeCompare(b.id));
  renderKits();
  updateActions();
}

async function initialize() {
  renderResults();
  empty(get('kits'), 'Loading saved kits…', 'Reading Chrome’s local storage.');
  syncTheme();
  try {
    const data = await chrome.storage.local.get();
    for (const [id, kit] of Object.entries(data)) {
      if (id.startsWith('kit:')) kits.set(id, { ...kit, id });
    }
    if (data.theme && !document.documentElement.dataset.theme) {
      document.documentElement.dataset.theme = data.theme;
      syncTheme();
    }
    storageReady = true;
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      let changed = false;
      for (const [id, { newValue }] of Object.entries(changes)) {
        if (!id.startsWith('kit:')) continue;
        if (newValue) kits.set(id, { ...newValue, id });
        else kits.delete(id);
        changed = true;
      }
      if (changed) updateKits();
    });
  } catch {
    // Inspection and export still work if kit storage is unavailable.
  }
  updateKits();
}

initialize();
