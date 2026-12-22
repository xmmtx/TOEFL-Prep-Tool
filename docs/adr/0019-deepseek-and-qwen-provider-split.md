# DeepSeek text and Qwen multimodal provider split

## Status

Accepted; supersedes the provider assignments in ADRs 0001, 0002, 0003 and 0014. Their scoring, audio-evidence, routing-isolation and media-publication invariants remain unless stated below.

## Context

The previous Gemini/OpenAI split coupled Ears, Judges, TTS, images and vision to two provider families. The app needs a clear, server-side provider boundary: DeepSeek for text reasoning and text/vision calls, Qwen for audio understanding, audio judging, speech synthesis and image generation. Existing Attempts and Judge Reports must remain reviewable, and generation must keep working when optional scene assets fail.

## Decision

- DeepSeek is the primary HTTP provider for skill-backed text reasoning when `DEEPSEEK_API_KEY` is configured, followed by the Claude CLI and Codex CLI routes. It also supplies the text Judge for Writing and Speaking, and the vision call that locates focus regions in a generated scene.
- Qwen supplies the second Writing Judge, Speaking Ears (Qwen Audio Understanding), the Speaking audio Judge (Qwen Omni), and TTS and image generation for new Sets. Speaking uses MP3 input for Qwen Omni. DeepSeek scores the transcript and Delivery Report as a normal text Judge; this is not an audio-failure fallback.
- New Judge Report labels are `deepseek` and `qwen`. Historical `gemini` and `openai` labels remain valid in schemas, database migrations and review surfaces. Historical `text-fallback` mode remains readable; new transcript scoring uses `text`, while Qwen Omni uses `audio`.
- Qwen native services use `QWEN_BASE_URL`. OpenAI-compatible Chat Completions and Images endpoints use `QWEN_COMPATIBLE_BASE_URL`, which defaults to `QWEN_BASE_URL` and may be overridden with a Workspace-specific HTTPS origin. The API key and host must match the selected region.
- Qwen Image output is normalized to the bank's canonical WebP with the existing bounded ffmpeg media boundary before publication. Scene generation or focus-region failure remains non-fatal to Set publication. The image prompt remains private because it includes target sentences.
- Provider keys remain in the server environment. Docker Compose injects `.env` into the app container only; published ports remain loopback-only, and the named data volume remains unchanged.
- Setup status reports only whether keys, model configuration and API hosts are present. It never returns key values, model IDs or host values.

## Consequences

Scoring and generation now use two providers with distinct modalities instead of Gemini/OpenAI. Speaking requires Qwen for Ears and audio judging; Writing can continue with either available text Judge, while the scoring job still reports a single-Judge result when one provider fails. DeepSeek/Qwen API usage is billed by those providers; CLI fallback continues to use the signed-in subscription quota.

The interface preserves old persisted reports and supports old diagnostic provider labels. Provider routing changes do not rewrite published Sets or past Attempts. Region, Workspace and model availability must be configured against the provider account actually in use.

Focused contracts live in `server/test/config.test.ts`, `server/test/judges.speaking.test.ts`, `server/test/sceneImage.test.ts`, `server/test/routes.setupStatus.test.ts` and `server/test/db.schemaVersion.test.ts`.
