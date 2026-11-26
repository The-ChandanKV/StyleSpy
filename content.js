(() => {
  const colours = new Map();
  const typography = new Map();
  const normalized = new Map();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const sides = ['Top', 'Right', 'Bottom', 'Left'];
  let totalColours = 0;
  let visibleElements = 0;

  function toHex(colour) {
    if (normalized.has(colour)) return normalized.get(colour);
    let channels;
    const rgb = /^rgba?\(([^)]+)\)$/.exec(colour);
    if (rgb) {
      const [red, green, blue, alpha = 1] = rgb[1].split(',').map(Number);
      if (alpha > 0) channels = [red, green, blue];
    } else {
      // Test alpha separately, then rasterize an opaque sRGB equivalent to avoid
      // losing RGB precision through premultiplied alpha.
      const alpha = /\/\s*([\d.]+)(%)?\s*\)$/.exec(colour);
      if (!alpha || Number(alpha[1]) > 0) {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = colour.replace(/\/[^)]+\)$/, ')');
        context.fillRect(0, 0, 1, 1);
        const [red, green, blue, opacity] = context.getImageData(0, 0, 1, 1).data;
        if (opacity) channels = [red, green, blue];
      }
    }
    const hex = channels
      ? '#' + channels.map(value => Math.round(value).toString(16).padStart(2, '0')).join('').toUpperCase()
      : null;
    normalized.set(colour, hex);
    return hex;
  }

  function countColours(values, role) {
    for (const hex of new Set(values.map(toHex))) {
      if (!hex) continue;
      if (!colours.has(hex)) {
        colours.set(hex, { hex, count: 0, roles: { background: 0, text: 0, border: 0 } });
      }
      const entry = colours.get(hex);
      entry.count++;
      entry.roles[role]++;
      totalColours++;
    }
  }

  function inspect(style, hasText, hasBox) {
    if (hasBox) {
      countColours([style.backgroundColor], 'background');
      const borders = sides.filter(side =>
        parseFloat(style['border' + side + 'Width']) > 0 &&
        !['none', 'hidden'].includes(style['border' + side + 'Style'])
      );
      countColours(borders.map(side => style['border' + side + 'Color']), 'border');
    }
    if (hasText) {
      countColours([style.color], 'text');
      const { fontFamily: family, fontSize: size, fontWeight: weight } = style;
      const key = JSON.stringify([family, size, weight]);
      if (!typography.has(key)) typography.set(key, { family, size, weight, count: 0 });
      typography.get(key).count++;
    }
  }

  function hasText(element, needsRange) {
    for (const node of element.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !/\S/.test(node.data)) continue;
      if (!needsRange) return true;
      const range = document.createRange();
      range.selectNode(node);
      if ([...range.getClientRects()].some(rect => rect.width && rect.height)) return true;
    }
    return false;
  }

  const roots = [document];
  const unpainted = 'script, style, noscript, template, title, desc, defs, metadata';
  for (const root of roots) {
    for (const element of root.querySelectorAll('*')) {
      if (element.closest(unpainted)) continue;
      if (element.shadowRoot) roots.push(element.shadowRoot);
      const style = getComputedStyle(element);
      if (style.visibility !== 'visible') continue;
      const options = { opacityProperty: true, contentVisibilityAuto: false };
      const hasBox = element.checkVisibility(options) &&
        [...element.getClientRects()].some(rect => rect.width && rect.height);
      const outerBox = element.assignedSlot || element.parentElement || root.host;
      const textWithoutBox = style.display === 'contents' &&
        Number(style.opacity) > 0 && (outerBox?.checkVisibility(options) ||
          getComputedStyle(outerBox || element).display === 'contents') &&
        hasText(element, true);
      if (!hasBox && !textWithoutBox) continue;
      visibleElements++;
      const rendersValue = (element instanceof HTMLInputElement &&
        /^(text|search|email|tel|url|password|number|button|submit|reset)$/.test(element.type)) ||
        element instanceof HTMLTextAreaElement;
      const rendersSelection = element instanceof HTMLSelectElement &&
        [...element.selectedOptions].some(option => option.text.trim());
      const rendersText = textWithoutBox || hasText(element, false) ||
        (rendersValue && Boolean(element.value || element.placeholder)) || rendersSelection;
      inspect(style, rendersText, hasBox);
      if (!hasBox) continue;
      for (const pseudo of ['::before', '::after']) {
        const decoration = getComputedStyle(element, pseudo);
        if (['none', 'normal'].includes(decoration.content) || decoration.display === 'none' ||
            decoration.visibility !== 'visible' || Number(decoration.opacity) === 0) continue;
        inspect(decoration, /^["'].+["']$/.test(decoration.content), true);
      }
    }
  }

  return {
    visibleElements,
    colours: [...colours.values()]
      .sort((a, b) => b.count - a.count || a.hex.localeCompare(b.hex))
      .map(entry => ({ ...entry, percentage: entry.count * 100 / totalColours })),
    typography: [...typography.values()].sort((a, b) => b.count - a.count)
  };
})();
