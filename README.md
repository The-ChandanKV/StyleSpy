# StyleSpy – Website Design Inspector

StyleSpy is a Manifest V3 Chrome extension that inspects the current tab’s colours and typography, saves design kits locally, and exports reusable CSS variables. It uses HTML, CSS and vanilla JavaScript. There is no build step.

## Install in Chrome

1. Open `chrome://extensions` in Chrome 125 or newer.
2. Turn on **Developer mode**.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Open the Chrome Extensions menu and pin **StyleSpy** for quick access.
5. Visit a website, click the StyleSpy toolbar icon and select **Scan Website**.

To test local HTML files, either serve the project from localhost or turn on **Allow access to file URLs** in StyleSpy’s extension **Details**. Chrome blocks inspection on internal pages such as `chrome://settings` and the Chrome Web Store.

## Inspect, save and export

- **Colours** lists the merged palette from highest to lowest usage. Click a swatch to copy its HEX value. Its tooltip shows background, text and border counts.
- **Typography** groups text by its computed font family, size and weight. Click a property to copy its exact value. The type sample uses fonts available to the popup and may display a fallback for a website’s custom font.
- **Save kit** captures the current scan under a name you choose. Use **Saved Kits** to view, rename or delete it. Kits and the chosen theme persist in the same Chrome profile.
- **Copy CSS** and **Download CSS** export the current scan or the saved kit you opened. Colours use `--colour-1`, `--colour-2` and so on. Text styles use matching `--font-family-1`, `--font-size-1` and `--font-weight-1` variables.

## Demo

Open [demo.html](demo.html) in Chrome. Scan a website, select **Download CSS**, then choose the downloaded file using **Open StyleSpy CSS**. The preview uses the first three palette entries and first two text styles, with sample values where a variable is absent.

To use the exported CSS in a project, link the downloaded stylesheet and reference its variables in your own rules:

```css
.heading {
  color: var(--colour-1);
  font-family: var(--font-family-1);
  font-size: var(--font-size-1);
  font-weight: var(--font-weight-1);
}
```

## Scan scope

StyleSpy reads computed styles in the main document and open shadow roots, including rendered content below the fold. It excludes hidden boxes, zero-opacity content and fully transparent colours. Usage is a share of counted colour occurrences, with one occurrence per colour and role on each inspected box. Borders of the same colour on one box count once. HEX values use sRGB. For partially transparent colours, the HEX represents the underlying colour without its opacity.

The scan covers solid background, text and border colours and computed text properties. It does not sample pixels from images, gradients, videos or canvas, or traverse iframes and closed shadow roots. Scan again after scrolling or interacting with a page if it loads more content dynamically.

## Permissions and privacy

- `activeTab` grants temporary access when you invoke StyleSpy.
- `scripting` runs `content.js` on demand to read computed styles.
- `storage` keeps design kits and a theme preference in `chrome.storage.local`.

Processing is local. A saved kit contains the source hostname, counts, style values, kit name and save timestamp. StyleSpy sends no website or kit data to external services. It uses the browser’s native file download and clipboard APIs.

## Project files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension metadata, action, icons and permissions |
| `popup.html`, `popup.css`, `popup.js` | Popup layout, theme, kit management and export |
| `content.js` | On-demand computed-style scanner |
| `icons/` | PNG extension icons |
| `demo.html` | Sample page and CSS variable preview |
| `prompts.md`, `TESTING.md` | Development brief and test record |
