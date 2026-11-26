# StyleSpy test record

Verification ran on 26 November 2026 in Google Chrome 158.0.8127.37 on Windows. An isolated Chrome profile loaded the unpacked extension through the Chrome DevTools Protocol. The browser’s extension action opened the real popup and granted temporary access to the active tab. The workflow was automated in Chrome. The manual steps below remain available for a final local check.

## Five live website scans

For each site, Chrome DevTools’ CSS domain reported the computed text colour, font family, font size and font weight of a visible text element. The test verified that the scan contained both the matching text colour and the exact typography tuple, and that the popup rendered all returned swatches. Counts are a snapshot. On repeat runs, W3C’s font stack changed as stylesheets loaded and MDN intermittently timed out, so live-site results and timing can vary.

| Website | Colours | Text styles | Sample text HEX | Computed font family | Size | Weight |
| --- | ---: | ---: | --- | --- | --- | --- |
| [Example Domain](https://example.com/) | 3 | 2 | `#000000` | `system-ui, sans-serif` | 16px | 400 |
| [Python.org](https://www.python.org/) | 50 | 22 | `#CACCCE` | `SourceSansProRegular, Arial, sans-serif` | 24px | 400 |
| [W3C](https://www.w3.org/) | 9 | 11 | `#111111` | `"Trebuchet MS", Geneva, sans-serif` | 28.832px | 600 |
| [MDN Web Docs](https://developer.mozilla.org/en-US/) | 9 | 16 | `#FFFFFF` | `Inter, sans-serif` | 40px | 400 |
| [IANA](https://www.iana.org/) | 7 | 4 | `#666666` | `Noto, sans-serif` | 16px | 400 |

## Additional checks completed

| Check | Observed result |
| --- | --- |
| Deterministic scan fixture | `#123ABC` merged two text uses, one background use and one border use into the first swatch. Usage shares summed to 100% before rounding. Modern CSS colours, a partially transparent background and text on a `display: contents` element were captured. Hidden elements, an opacity-zero subtree and fully transparent colours were excluded. |
| Clipboard | Read back the swatch HEX, font family, size, weight and generated CSS from Chrome’s clipboard. Chrome used Windows line endings for clipboard CSS. |
| Download | Downloaded `acceptance-kit-tokens.css` from a saved kit and compared its contents to the copied CSS after normalizing line endings. |
| Kit and theme persistence | Saved a kit, closed Chrome, then started a new Chrome process using the same test profile. The kit and theme preference survived. Opened the kit, exported its CSS, renamed it, cancelled a delete, then confirmed deletion and verified the empty state. |
| Demo CSS | Loaded the downloaded CSS into `demo.html`. The first preview swatch changed from `rgb(64, 120, 99)` to `rgb(18, 58, 188)`. The preview heading’s computed family, size and weight matched the exported values. |
| Restricted page | Scanning `chrome://version` showed the restriction message in the popup. |
| Console and syntax | Chrome reported no extension console errors or uncaught exceptions in the completed workflow. The demo reported no uncaught errors while applying the download. Both extension JavaScript files passed `node --check`. |
| Visual review | Inspected screenshots of the popup layout at 408px in light mode and 330px in dark mode, using sample palette and typography data. |

## Manual checks on your Chrome profile

1. Follow [the installation instructions](README.md#install-in-chrome) using the **Load unpacked** button in your regular Chrome window. Pin StyleSpy and check that its icon and popup appear at your display scaling.
2. On a website, open DevTools **Elements → Computed** and select a visible heading, a background and a bordered element. Compare their values with StyleSpy. Click a swatch and a typography property, then paste them into a text editor.
3. Save a kit, close every Chrome window, restart Chrome and open the kit from **Saved Kits**. Try **Copy CSS** and **Download CSS**, then apply the downloaded file in [demo.html](demo.html).
4. To exercise the optional local-file path, open `demo.html` as a `file://` URL. Try scanning before and after enabling **Allow access to file URLs** in extension Details.
