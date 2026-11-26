# StyleSpy development prompts

The project started from the user’s build request. The implementation and verification prompts below summarize how that request was applied.

1. **Project brief.** Build a fully functional Chrome extension named StyleSpy – Website Design Inspector in the current workspace. Use HTML5, CSS3, vanilla JavaScript, Manifest V3 and Chrome Storage. Keep it lightweight, backend-free and ready to load unpacked.
2. **Extract design tokens.** Inspect the active website with `chrome.scripting` and `getComputedStyle()`. Exclude hidden content and transparent colours. Merge colours into ranked HEX swatches with usage percentages. Group computed font families, sizes and weights, and make each value individually copyable.
3. **Build the popup and kit workflow.** Provide Colours, Typography and Saved Kits tabs, a scan action, light and dark themes, and loading, empty, error and copy feedback. Implement local kit save, view, rename and delete. Export reusable CSS variables via clipboard and download.
4. **Prepare the demo and submission.** Supply all extension files, PNG icons, Load Unpacked instructions, a demo that applies exported variables, and this prompt and test record.
5. **Verify in Chrome.** Compare results from five live websites against DevTools computed styles. Check hidden and transparent cases, clipboard values, downloaded CSS, kit persistence after a full browser restart, and extension errors. Record what ran and list any outstanding manual steps.
