# AI Color Analysis Scanner — Design

**Date:** 2026-07-27
**Status:** Approved for planning

## Purpose

Build a web app that scans a person's photos, reads their undertone/overtone,
and determines their palette within the Global Color Analysis™ 22-Palette
System. The result names one of the 22 palettes and returns the full guidance
already encoded for that palette (color dimensions, makeup, metals, hair advice,
colors to avoid, sister palettes).

This is a from-scratch build. The existing `color_analysis_ai_program.jsx` in the
repo is a static reference tool (it displays a system prompt and lets you browse
palettes) — it is used only as the **source of the palette data and methodology**,
not carried forward as the app.

### Source material note

The two Google Drive links provided (the "guide" file and the "assets" folder)
both resolve to the same `color_analysis_ai_program.jsx` already present in the
repo (owner: becky@globalcoloranalysis.com). There is no separate PDF guide and
no swatch-image assets. The complete methodology — 22 palettes, 5 undertone
categories, 7-step analysis, elimination rules, default rules, complexion-change
indicators, tonal/blend formulas, sister-palette map, and hair-level scale — is
fully contained in that file and is the authoritative source for this build.

## Decisions (locked)

| Decision | Choice |
|---|---|
| Analysis engine | Vision LLM (multimodal Claude) with the 22-palette methodology as system prompt |
| Model | Claude Sonnet 5 vision by default; swap to Opus via one config/env line |
| Match target | The 22 palettes only (no physical product catalog) |
| User flow | Guided multi-photo wizard (2–3 photos with on-screen tips), analyzed together |
| Backend | Vercel serverless function holding the API key; frontend + fn deployed together |
| Frontend stack | Existing Vite + React |

## Architecture

The system breaks into small, independently testable units:

### `src/data/palettes.js` — single source of truth
Pure data, no dependencies. Extracted verbatim from the reference jsx:
- `PALETTES` — the 22-palette database (undertone, value, chroma, contrast,
  complexion, hair, eyes, contrast detail, makeup, metals, hairAdvice,
  parentSeasons, irisPatterns, description, category).
- `COMPLEXION_CHANGES`, `TONAL_FORMULAS`, `BLEND_FORMULAS`,
  `ANALYSIS_FEATURES`, `SISTER_PALETTES`, `palette_colors`, hair-level scale.

Both the prompt builder and the result UI import from here, so the palette
definitions never drift between what the model is told and what the UI renders.

### `src/lib/buildSystemPrompt.js` — data → prompt
Pure function. Takes the palette data and produces the analysis system prompt
string (the 7-step methodology + palette database + output-format instructions).
Ports `generateSystemPrompt()` from the reference jsx, adjusted to instruct the
model to return **structured JSON** (see schema below) rather than prose.

### `src/lib/analysisSchema.js` — result contract + guard
Defines the expected result object shape and a validator:
- Shape: `{ characteristics, undertone, value, chroma, contrast, top3[],
  finalPalette, confidence, reasoning }`.
- `isValidPalette(name)` — returns true only if `name` is one of the 22 keys in
  `PALETTES`. Used server-side to guard model output.

### `src/lib/imagePrep.js` — client image handling
Pure-ish browser util. Validates file is an image, resizes/compresses via canvas
to a max dimension and JPEG quality, returns base64. Keeps upload payloads small
and rejects non-images before they reach the network.

### `src/components/Wizard/*` — capture flow
Three-step guided wizard:
1. Natural-light face photo (tips: face a window, no direct sun, no filter).
2. Hair-back / forehead-visible photo.
3. Optional third photo (e.g. no-makeup or neck/jaw) for confirmation.
Each step: capture or upload, preview, per-step lighting/quality tips. Collects
the prepared images and submits.

### `src/components/Result/*` — display
Renders the analysis result. Given `finalPalette`, looks up
`PALETTES[finalPalette]` and shows: palette name + description, the four color
dimensions, the model's observed characteristics and reasoning, top-3 candidates
with confidence, makeup guidance, best/also-good metals, hair advice, colors to
avoid, and sister/sub-palettes.

### `api/analyze.js` — Vercel serverless function
The only unit with the API key. Responsibilities:
- Accept `POST { images: [base64,...] }`.
- Build the request: system prompt from `buildSystemPrompt`, user message with
  the images.
- Call Claude vision, request JSON output.
- Parse and validate against `analysisSchema`; enforce `finalPalette` ∈ 22.
  If invalid, retry once with a corrective instruction; if still invalid, return
  a structured error.
- Return the validated result to the client. Never persist images.

## Data flow

```
photos (wizard)
  → imagePrep: validate + resize + compress → base64[]
  → POST /api/analyze { images }
  → api/analyze: system prompt + images → Claude vision
  → model → JSON { characteristics, undertone, value, chroma, contrast,
                    top3, finalPalette, confidence, reasoning }
  → validate finalPalette ∈ PALETTES (retry once if not)
  → response → client
  → Result: PALETTES[finalPalette] → full guidance render
```

## Error handling

- **Unclear / bad-lighting photo:** model returns low `confidence` plus retake
  guidance; UI surfaces it and offers to add/replace a photo.
- **Model returns a non-palette:** server retries once with a corrective nudge;
  if it still fails, returns an error asking the user to resubmit.
- **Oversized image:** client compresses in `imagePrep`; non-image files
  rejected before upload.
- **Missing API key / rate limit / upstream error:** function returns a 4xx/5xx
  with a friendly message; UI shows a retry action.

## Privacy

Photos are processed in memory only. They are not stored to disk, not written to
a database, and not logged. This is stated in the UI on the capture screen.

## Testing

- **Unit:** `isValidPalette` (accepts the 22, rejects others); `buildSystemPrompt`
  snapshot (all 22 palettes present, output-format section present); `imagePrep`
  (rejects non-image, downsizes oversized input) with a mocked canvas.
- **API:** `api/analyze` with a mocked Anthropic client — asserts schema
  validation, the 22-palette guard, and the single-retry path on bad output.
- **Manual:** run the wizard end-to-end with a few sample photos across
  undertones and confirm plausible palette calls.

## Out of scope (YAGNI)

- No user accounts, no database, no saved analysis history.
- No physical makeup product catalog / SKU matching.
- The reference palette-explorer UI is **not** included in the MVP. It may later
  be added as a browsable "palette library" page if desired.

## Accuracy caveat (carried into UI copy)

Consistent with the source methodology: the analysis is a well-informed starting
point, never claimed as 100% certain. In-person draping remains the gold
standard. The UI communicates this.
