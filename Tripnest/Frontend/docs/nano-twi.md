# Offline Twi read-aloud (nano-twi)

`ListenButton` already works — it calls the server route (`POST /api/speech`, GhanaNLP TTS). This
document is about making Twi read-aloud run **fully offline in the browser** with
[nano-twi](https://github.com/ghananlp/nano-twi): zero cost per playback, no connection needed,
and the text never leaves the device. That last point matters for a tenancy agreement.

The application code is already wired for it. When an offline provider is registered,
`ListenButton` uses it automatically and skips the server — see `src/lib/localSpeech.ts` and the
`localSpeechFor()` calls in `src/components/ui/ListenButton.tsx`. **Nothing in any page changes.**

## Why this isn't just an `npm install`

nano-twi is [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Matcha-TTS + Vocos) compiled to
WebAssembly, plus a ~26 MB model bundle. There is no turnkey npm package that ships the model, so
integration is: host the model, load the WASM, register the provider. It must be validated in a
real browser — which is why it's documented here rather than committed half-working.

## Steps

1. **Get the model bundle** from
   [huggingface.co/ghananlpcommunity/nano-twi](https://huggingface.co/ghananlpcommunity/nano-twi),
   folder `sherpa-onnx/`:
   - `twi_ep045_steps4.onnx` (acoustic, best quality) or `…steps2.onnx` (faster)
   - `vocos-22khz-univ.onnx` (vocoder)
   - `tokens.txt`
   - `espeak-ng-data/` — **ship exactly this folder**; pronunciation depends on it.

2. **Host it as a static asset**, not bundled — it's 26 MB. Put it behind `public/tts/` (served
   at `/tts/…`) or a CDN. Never import it into the JS bundle.

3. **Add the WASM runtime.** Use the sherpa-onnx WASM TTS build (verified with sherpa-onnx
   1.12.x–1.13.x; `sherpa-onnx` is on npm at a matching version). Follow
   [the sherpa-onnx WASM TTS guide](https://github.com/k2-fsa/sherpa-onnx/tree/master/wasm/tts) to
   produce the loader, pointed at the hosted model paths.

4. **Register the provider once at startup** (e.g. in `main.tsx`), after the model has loaded.
   Load lazily on first use so the 26 MB never blocks initial paint:

   ```ts
   import { registerLocalSpeech } from './lib/localSpeech';
   import { LANGUAGE } from './api/translate';

   let ttsPromise: Promise<NanoTwi> | null = null;
   const loadTts = () => (ttsPromise ??= initNanoTwi('/tts')); // your sherpa-onnx loader

   registerLocalSpeech({
     supports: (lang) => lang === LANGUAGE.twi,          // Twi only; Ga stays on the server
     synthesize: async (text) => {
       const tts = await loadTts();
       const wav = await tts.generate(text);             // Float32 samples + sample rate
       return wavBlob(wav);                              // wrap as a playable audio/wav Blob
     },
   });
   ```

That's the whole surface. `supports` gates which languages go offline (start with Twi; Ga and Ewe
keep using the server route until nano-twi covers them), and `synthesize` returns a Blob or null —
null falls back to the server automatically, so a model that fails to load degrades gracefully
instead of breaking the button.
