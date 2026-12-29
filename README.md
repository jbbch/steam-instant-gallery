# Steam Instant Gallery

A desktop Firefox and Zen extension that previews screenshots and trailer posters while the Steam Store gallery initializes. The preview uses the existing placeholder. Steam supplies the interactive controls once it loads.

## Try it locally

In Firefox 142 or newer, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `extension/manifest.json`. Disable earlier gallery userscripts. Open a Steam game page and reload with the cache disabled. Toggle trailer autoplay and check that the preview disappears when the native gallery mounts.

## Build and test

Run from the repository root.

- `node test.cjs` checks both resolution preferences using a simulated browser environment.
- `python build.py` packages the five extension files into an unsigned ZIP.
- `npx addons-linter steam-instant-gallery-1.1.0.zip` checks the archive with Mozilla's validator.

No compilation is required. The preview symbols use CSS. The extension includes no game artwork.

## Privacy

The extension reads gallery metadata and the Steam trailer autoplay preference locally. It stores one resolution setting in browser local storage. High resolution is enabled by default and may use extra bandwidth. Image requests go directly to Steam image hosts and expose normal request information to those providers. There is no developer server or analytics.

Steam is a trademark of Valve Corporation. This independent project is not affiliated with or endorsed by Valve.
