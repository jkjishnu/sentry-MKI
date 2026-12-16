# MK II release checks · 17 December 2026, Singapore

## 2.1.1 follow-up

Offline checks cover keeping the question in the input during a cooldown, sending the same still with chat, automatically checking a newly visible image when the rolling window reopens, and replacing a video player with another using the same URL. The 2.1.1 script SHA-256 is 39c23e725ebf666b4bef3fb2d39b57cf060fc6eb711d2f868bb31716a24d79aa. The packaged copy passed a byte-for-byte comparison. The production provider tests below were made on 2.1.0. No additional provider calls were needed for this client patch.

## Offline

Node 24 syntax checks covered the userscript, inline website JavaScript and Edge entry point. Run the two Node tests listed in README. The Edge harness exercises 24 mocked cases. The client harness uses simulated media elements and a controlled clock. It checks consent, deduplication, a stale reply, quota failure, automatic cap, frame timestamp, timeout, protected playback and disabling. Conventional cuts, CGI, filters, compression and ambiguous scores were simulated. These tests exercise decision logic and cannot estimate real-world accuracy.

The ZIP passed integrity testing. Its script matched the separate download byte for byte. SHA-256 of the 2.1.0 script is 395986d7bdbb565e47d77b14c76a9f5faddd2c485d105039fdc368b0866c1d08. Active files were checked for common credential patterns. A public anon JWT is expected. This was not a full historical secret audit.

## Cloud Chrome and production services

The public Pages site loaded 2.1.0. Both download links worked. The local disclosure fixture triggered with Vision AI off. Changing examples replaced the active chat. Returning to the portrait used its cached result before a deliberate rescan.

| Input | Observed result |
| --- | --- |
| Generated fox, backend v15 | 96% detector score, high signal unconfirmed. Follow-up discussed glasses, staging and what to inspect. |
| Historical Grace Hopper photograph, v15–17 | 1% low signal. v15 guessed a name from a badge. v16 incorrectly inferred a composite. v17 described the uniform, cap, glasses and background and suggested locating the original portrait. |
| MDN flower clip, v15 | Automatic scan after play. Low signal at 1% on a still at 0.0 seconds. No motion analysis. |

Six successful Groq responses and five successful Sightengine responses were recorded during this test window. The follow-up used no detector reservation. Only the portrait was repeated on v17. Visual models can still invent details. The sample size is too small for performance claims.

## Before submission

- [x] Publish the live lab, guide, source, userscript and ZIP.
- [x] Verify genuine provider calls and local mode.
- [ ] Check the installation and keyboard on physical iPad Safari. Confirm a trusted photo page works with the extension alone.
- [ ] Try permitted YouTube and Facebook media and a conventional movie edit. Record restrictions honestly.
- [ ] Record and review the [demo](DEMO.md), then add its public viewing link.
- [ ] Recheck the live link, available quota and competition disclosure requirements. Submit the lab URL as the live app and the repository as source.

## Gallery and published downloads

Cloud Chrome loaded 2.1.1 and downloaded both the ZIP (118,446 bytes) and script (162,202 bytes). Its file chooser could not access the browser capture directory, so device file selection is still unverified. Run `node tests/gallery.mjs` for the offline gallery test. It executes the actual inline gallery handler with a simulated DOM and both example JPEGs. It checks preview creation, labels, size and MIME filtering, the six-file cap, replacement and object URL cleanup. It does not exercise native file selection or image decoding.

## 2.1.2 sampled video frame

The offline client regression advances a single video from 1.6 s to 14 s. It verifies that the displayed sample matches the request payload, playback alone does not trigger a rescan, manual sampling refreshes the timestamp and disabling Vision AI removes the preview. Native iPad rendering of this update remains unverified. The 2.1.2 userscript SHA-256 is 48462a745e672f3774bf728fc65e4cb8b06c08e35b3b950c8e7321997a12815f.

## 2.1.3 disclosure and layout checks

The offline client tests simulate a visible AI content overlay and a matching single-media post, a 1% detector score with a disclosure, a 99% warning with and without the label, a 23-second rate limit advancing to 17 seconds, unrelated labels, removal of a label and a question after a disclosure. These are test fixtures only. They make no provider calls. The panel uses the visual viewport and a scrollable message area. Physical iPad Safari layout with the keyboard and Facebook’s current page markup still need verification.
