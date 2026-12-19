[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

# Chronika

**Play online:** https://agapovpavel387-code.github.io/chronika/

Chronika is a Russian-language survival text RPG about waking up in the past. The world is computed by a deterministic engine, not by the model: time, places, people, health, hunger, money and consequences are tracked in code. Pollinations supplies the narrator and scene illustrations that turn each turn's state into prose and a picture.

## Features

- Deterministic survival simulation with its own world state and memory.
- Pollinations text and image models narrate each turn and illustrate scenes.
- Sign in with the **"Войти через Pollinations"** button to use your own Pollinations balance. No API keys are pasted into the page and no secret keys are shipped in the client.
- Offline mode: a ready-made world is playable with the local engine without signing in.
- Progress is saved locally in the browser.

The interface is currently in Russian. The Pollinations sign-in button follows the Bring Your Own Pollen flow via `<polli-connect>` and a publishable app key.

## How Pollinations is used

- Text: `https://gen.pollinations.ai/v1/chat/completions` for narration and optional world generation. The fallback chain contains only models marked `paid_only: false` in the live model catalog: `z-ai/glm-5.3-flash` (default), `openai/gpt-5.6-terra`, `nvidia/nemotron-3.5-lightning`.
- Images: `https://gen.pollinations.ai/image/...` for scene frames, stored in the browser.
- Authentication: the visitor's key comes from the `<polli-connect>` widget and stays in the browser tab.
- Without a signed-in account, the game silently falls back to the offline engine.

## Run locally

The published site is static: `index.html`, `media/` and the optional source files. Open it through any static HTTP server, or serve the folder locally:

```sh
python -m http.server 8080
```

Then open `http://localhost:8080/`. The local server mode on port 8765 and `file://` opening are also supported by the full game project.

To rebuild `index.html` from `src/` (Python 3, no dependencies):

```sh
python build.py
```

`src/` contains the template, styles and game scripts, including the browser-side Pollinations adapter in `src/js/08.web.js`.

## License

MIT — see [LICENSE](LICENSE).
