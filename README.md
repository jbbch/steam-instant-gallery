# Steam Instant Gallery

Preview a screenshot or trailer poster while the Steam Store loads its desktop gallery. The preview uses Steam’s temporary placeholder. Steam takes over as soon as its controls are ready.

```text
Page arrives          Preview appears             Steam takes over
┌──────────────┐      ┌──────────────┐            ┌──────────────┐
│              │      │  Screenshot  │            │  Screenshot  │
│              │  →   │  or poster   │     →      │  or video    │
└──────────────┘      └──────────────┘            └──────────────┘
                      ▣  □  □  □  □               ◀ ▣ □ □ □ □ ▶
                      Visual only                 Interactive
```

## Try it locally

In desktop Firefox 142+ or a compatible Zen browser, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `extension/manifest.json`. Disable earlier gallery userscripts. Temporary installs end on restart.

Open a [Steam game page](https://store.steampowered.com/app/3874950/) and reload with cache disabled. Toggle trailer autoplay and confirm that the preview disappears when Steam’s gallery mounts. On cached pages it may appear only briefly. This extension does not change the Steam desktop app.

## Screenshot quality

Choose a mode in the extension’s preferences and reload the game page.

- **Automatic** uses the full image above 600 physical pixels of gallery width. This is the default for new installs.
- **Standard** saves bandwidth by skipping full-size preview requests.
- **High** prefers the full screenshot at any width.

Saved high and standard preferences carry over from v1.1.0. Trailer posters use the size Steam supplies. Steam can independently download other resolutions.

## Build and test

Run from the repository root with Node.js 24 and Python 3.9 or newer.

```sh
node --test test.cjs
python build.py
npx --yes addons-linter@10.18.0 steam-instant-gallery-1.2.0.zip
```

The build only archives readable files and the MIT license. No compilation or external runtime dependencies are required. The preview symbols use CSS. The extension includes no game artwork.

## Privacy and support

The extension reads gallery metadata and the Steam trailer autoplay preference locally. It stores a quality setting in browser local storage. Image requests go directly to Steam image hosts and expose ordinary request information to those providers. There is no developer server or analytics.

[Report an issue](https://github.com/jbbch/steam-instant-gallery/issues) · [Changelog](CHANGELOG.md) · [MIT license](LICENSE)

Steam is a trademark of Valve Corporation. This independent project is not affiliated with or endorsed by Valve.
