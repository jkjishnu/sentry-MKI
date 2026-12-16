# Sentry — RyzeHacks

Sentry is a browser companion for student media literacy. It examines accessible images and sampled video frames, explains possible AI-generation signals, and supports follow-up questions without leaving the page.

## Try MK II

[Live testing page](https://jkjishnu.github.io/sentry-MKI/live/mkii.html)

[Userscript 2.0.2](https://jkjishnu.github.io/sentry-MKI/downloads/Sentry200.user.js)

Install in a compatible userscript manager, enable Vision AI, and open accessible media. The testing page requires the userscript for the browser companion. Ask Sentry what it observed and how to verify the source.

## Architecture

Safari userscript → Supabase Edge Function → Sightengine image detector and Groq vision/conversation model. Provider credentials are server-side. Vision AI requires consent before sending media samples and questions.

## Limitations

Detector scores are signals, not proof of authenticity. Conventional editing, CGI and compression can cause false positives. Sampled frames cannot establish continuous motion. Protected or cross-origin media may be inaccessible. Free-tier API quotas and provider availability can interrupt analysis. The legacy release is separate from MK II.

## Verification status

Backend provider successes have been observed in logs and the companion has returned assessments on Safari. Version 2.0.2 changes status labels and repeat scanning; end-to-end Safari regression testing of this version is pending. Use the direct userscript link rather than an older ZIP.
