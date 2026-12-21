# Indagora · demo video

The 3-minute demo video (https://youtu.be/G1YpbEGqHDs), built with [Remotion](https://www.remotion.dev). It is a separate npm project: nothing here ships with the product.

| Path | What it is |
|---|---|
| `src/` | The Remotion composition (`Demo.tsx`), timeline, subtitles and narration blocks |
| `guion/` | The English script and the plain-text narration blocks used for the voice-over |
| `public/clips/`, `public/paneles/` | Product footage and stills cut from the recorded takes |
| `scripts/grabar-tomas.mjs` | Records takes of the local app with Playwright |
| `scripts/clips.mjs`, `alinear.mjs`, `subtitulos.mjs`, `montar-audio.mjs` | Cut clips, align the script with whisper.cpp timings, build subtitles, mix the audio |
| `scripts/capturas-readme.mjs` | Takes the screenshots in `docs/img/` from the demo case (needs a server in `DEMO_MODE`) |

```powershell
npm install
npx remotion studio
npx remotion render
```

Heavy local files (raw takes, narration MP3s, whisper.cpp) are ignored by `.gitignore`. The voice-over was generated with ElevenLabs (free plan). Remotion has its own license: https://www.remotion.dev/license. The MIT license of this repository covers the project's own code, not Remotion.
