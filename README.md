# Sentry Local 3.2 — on-device research edition

[Open Sentry Local](https://jkjishnu.github.io/sentry-MKI/live/local.html) · [Browser watchdog userscript](https://raw.githubusercontent.com/jkjishnu/sentry-MKI/main/downloads/SentryLocal.user.js) · [Automated tests](https://github.com/jkjishnu/sentry-MKI/actions)

Sentry Local processes user-selected images or individual sampled video frames inside the browser using ONNX Runtime Web and the pretrained [GPTTrace CF ViT fine-tune v1](https://huggingface.co/nakas/gpttrace-cf-vit-ft-v1) model by Andrew Nakas, derived from Community Forensics (Park & Owens). Model weights: CC BY-SA 4.0. Sentry integrates this model; it does not claim to have trained it. The original SMOGY model falsely flagged a historical photo; Detectra v3 missed a known generated fox. GPTTrace was selected after a comparison across seven candidate configurations. On three labeled controls its browser scores were 99.8% for the AI fox, 0.003% for the Grace Hopper photo and 0.001% for the NASA astronaut photo. These development controls are not an independent accuracy benchmark.

No API key, payment, cloud inference, account, or per-scan quota is required. The initial model download (~24 MB) and runtime use public hosting, with browser caching where available. Hardware, storage, download availability, browser policies and video decoding still constrain use. The model URL is pinned to the release revision. A low signal does not prove authenticity; this tool cannot authenticate audio or temporal deepfakes. The 0.90 high-signal and 0.20 low-signal thresholds are conservative project heuristics, not independently validated. Local question responses are fixed guidance, not generative chat.

The standalone lab supports uploaded images and one or five sampled video frames; the watchdog monitors accessible media and AI disclosures. Safari userscript and cross-origin capture compatibility require device testing. Disable older Sentry scripts before installing this edition. Automated Chromium checks are available in Actions; small labeled control tests are not independent accuracy validation.

---

## Legacy cloud edition (retained for recovery)

# Sentry MK II · RyzeHacks

**A digital watchdog for students who want to check a claim without losing their place.**

A convincing clip can slip into class notes before anyone thinks to check it. Sentry watches for visible disclosure labels and, with permission, checks an accessible image or video still in the page. Ask what looks unusual, then follow a suggested source check before citing or sharing.

[Try the live lab](https://jkjishnu.github.io/sentry-MKI/live/mkii.html) · [Installation guide](https://jkjishnu.github.io/sentry-MKI/#download) · [Userscript 2.1.3](https://jkjishnu.github.io/sentry-MKI/downloads/Sentry200.user.js) · [ZIP](https://jkjishnu.github.io/sentry-MKI/downloads/Sentry-MKII-2.1.3.zip)

## Try it in a minute

1. Open the live lab. Predict which sample has a traceable origin.
2. Tap the German Shepherd, choose **Enable Vision AI** and read the consent prompt. Hold the example in view. A scan uses the shared trial allowance.
3. Ask “Which visible detail supports that, and what else could explain it?” Open **Reveal the sources** to check the answer. Switch examples when ready. After two successful requests, the companion displays a countdown. Keep the next example visible and it will scan when ready, up to the automatic check limit. Other visitors share the same allowance.

The lab embeds the real script and only sees this page. Try up to six local image previews, the flower video or the clearly marked disclosure fixture. The examples are an OpenAI-generated fox and a historical [Grace Hopper portrait from Matplotlib](https://github.com/matplotlib/matplotlib/blob/main/lib/matplotlib/mpl-data/sample_data/grace_hopper.jpg). Their source labels stay outside the assessment request.

## Browse with Sentry on iPad

1. Install [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) and choose its scripts folder.
2. Download and unzip the package in Files. Move Sentry200.user.js to that folder. Disable older copies.
3. Enable Userscripts under Safari extensions and allow it on a trusted HTTPS site. Reload and check the script is enabled.
4. Open the dog, opt in and keep a photo or a playing video in view. Use the numbered selector for galleries. **Check current frame** samples the visible moment manually. The thumbnail and timestamp show what chat is referring to. Playback can advance while that frame stays selected. Turn off Vision AI before visiting sensitive content.

## Reading the result

| Label | Interpretation |
| --- | --- |
| AI content disclosed | A visible AI label appears linked to this post or media overlay. This remains visible even when a single frame scores low or a check is paused. Open the disclosure to see what it covers. |
| Likely AI-generated | Detector score at least 0.90 and a separate model reports a specific structural artifact or generator mark. Verify both. |
| High detector signal · unconfirmed | Score at least 0.90 without a supporting visual clue. Ordinary edits can mislead detectors. |
| Low AI signal | Score at most 0.20 with no reported strong clue. This cannot prove authenticity. |
| Inconclusive | Mixed or intermediate evidence, or only the visual model responded. |
| Analysis unavailable | A usable result could not be obtained. Check access and quota before retrying. |

Thresholds are project heuristics. A score is not a probability that a post is false. A real photo can carry a false caption. One still cannot establish motion or represent an entire video. CGI, filters, compression and model mistakes can mislead either service. Label matching uses post containers and visible overlap. It can be wrong. Creator labels, generic AI info links and unrelated page labels are kept separate.

## Architecture and privacy

- The userscript reads local labels, ranks visible media and draws a JPEG up to 768 pixels on its longest side. It caches up to 12 recent items in memory and automatically submits up to three per activation. It drops late replies after switches. No automatic retries.
- Supabase Edge Function **sentry-vision-mkii** checks input and uses a service-only PostgreSQL admission function. Two calls per rolling 61 seconds and 70 admissions per UTC day are shared across the project. Sightengine has a separate 40-reservation trial cap. Failed calls may use reservations. Provider limits can be tighter.
- [Sightengine genai](https://sightengine.com/docs/ai-generated-image-detection) scores one JPEG. [Groq vision](https://console.groq.com/docs/vision) independently describes it. Follow-ups send the same still, question and up to four context messages through Supabase to Groq only. When relevant, one of these summarizes the local AI disclosure and assessment. No full video, audio, page URL or title is included in the JSON payload. Network services may receive ordinary request metadata.
- Vision starts off. Consent applies to the current document, including in-page navigation. Disable it to clear local results and stop new submissions. Already transmitted requests cannot be recalled. Provider processing and retention policies apply. Avoid private, sensitive or identifying content. The function logs provider status codes and stores quota data, without intentionally storing media or chat.
- The browser contains a public Supabase **anon** JWT. Provider keys and the service role stay server-side. A public client cannot prevent deliberate quota consumption. Shared limits bound use.
- Browser permissions, cross-origin canvas rules, protected playback, restrictive page policies and embedded players can prevent access, including on YouTube and Facebook. This release still needs real iPad Safari and third-party playback testing.

[Release checks](QA.md) · [Recording guide](DEMO.md)

## Development

The live lab uses the same file as the ZIP. Serve the repository root over HTTP locally. Live scans consume quota. Run the offline tests with Node 24 from the repository root.

~~~sh
node --check downloads/Sentry200.user.js
node tests/edge.mjs
node tests/client.mjs
node tests/gallery.mjs
~~~

The Edge source and release migration target the existing sentry-cloud schema, including sentry_vision_daily and sentry_sightengine_reserve. Keep gateway JWT verification on. Configure GROQ_API_KEY, SIGHTENGINE_API_USER and SIGHTENGINE_API_SECRET only in Supabase secrets. Earlier packages and [pre-release source](https://github.com/jkjishnu/sentry-MKI/tree/e0863ed8c19e729165a632443703bb74961038ac) are retained for recovery.

Built with AI-assisted development. No validated detection accuracy or learning-speed improvement is claimed.
