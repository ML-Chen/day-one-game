# Which voice service for the game's prerecorded Mandarin and English?

Assumption, from the client: the shipped game makes no live AI calls. Every line is generated once, checked and shipped as an audio file. Services are judged on the quality of pre-made Mandarin, voice variety, the right to ship files in a children's game, and one-time cost.

Checked 28 December 2026. Prices exclude tax. "Mandarin Elo" is the score on Artificial Analysis's Controlled Voice Arena, Mandarin tab, read from the page's own data on 28 Dec 2026.

## Answer

- **Pick: Alibaba Qwen-Audio-3.1-TTS**, using Flash for Mandarin and Plus for English.
- **Runner-up: ElevenLabs Eleven v4**, only if ElevenLabs approves the game in writing.
- **Best Mandarin of all: ByteDance Seed TTS 3.0.** It would be the pick if the studio can contract for it outside the United States.
- **Do this whichever one is used:** have a fluent Mandarin speaker listen to every Chinese line before release.

## Why the audience decides this

The game is for ages 9 to 15, and some vendors restrict products for under-18s even when the audio is made in advance.

| Vendor | What the terms say | Source |
|---|---|---|
| ElevenLabs | "Apps, products, or experiences directed at individuals under 18 are prohibited unless we have assessed and approved them in writing." | https://elevenlabs.io/use-policy (updated 9 Oct 2026) |
| Google Gemini API | Must not be used "as part of a website, application, or other service" that is "directed towards or is likely to be accessed by individuals under the age of 18". | https://aistudio.google.com/docs/terms |
| Google, on audio made in advance | A developer asked whether shipping pre-made clips is allowed. The forum reply gave no legal answer. | https://discuss.ai.google.dev/t/gemini-api-terms-pre-generated-tts-audio-in-an-app-whose-audience-includes-under-18s/196200 |
| OpenAI | Allows serving minors, with extra safeguards. | https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance |
| Microsoft Azure | If the use is for children, disclosure must be clear enough for parents to understand the role of synthetic voices. | https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/text-to-speech/transparency-note |
| BytePlus (ByteDance) | Customers must "ensure age-appropriate experiences" and prevent inappropriate access by minors. | https://docs.byteplus.com/en/docs/legal/docs-acceptable-use-policy |
| Alibaba Cloud, Product Terms | A text search of the full page found no mention of children, minors or under-18s. | https://www.alibabacloud.com/help/en/legal/latest/alibaba-cloud-international-website-product-terms-of-service-v-3-8-0 |
| Alibaba Cloud, Membership Agreement | Bars content "harmful to minors". I found no ban on products for children. | https://www.alibabacloud.com/help/en/legal/latest/alibaba-cloud-international-website-membership-agreement |
| Alibaba Cloud, voice list | Suggests some built-in voices for "children's audiobooks" and "children's companionship". | https://help.aliyun.com/en/model-studio/qwen-audio-tts-voice-list |

## Mandarin quality

Artificial Analysis says these votes are blind and come from first-language speakers, with prompts written natively in each language (https://www.linkedin.com/posts/artificial-analysis_announcing-multilingual-text-to-speech-arena-activity-7508256405640888320-k7Kn). Every model speaks with the same cloned voices, so the board does not test original character voices.

Source for the table: https://artificialanalysis.ai/text-to-speech/leaderboard/controlled-voice (choose Mandarin)

| Rank | Model | Mandarin Elo | Listed price per 1M characters |
|---|---|---|---|
| 1 | Seed TTS 3.0 (ByteDance) | 1413 ±26 | none; marked "API not available in the US yet" |
| 2 | MOSS-TTS-2.0-Pro-Preview | 1394 ±26 | $2.99 |
| 3 | Qwen-Audio-3.1-TTS-Flash (Alibaba) | 1302 ±22 | $1.56 |
| 4 | Eleven v4 | 1301 ±19 | $80 |
| 5 | Eleven v4 Turbo | 1277 ±19 | $40 |
| 6 | LingX-TTS 2.0 | 1261 ±20 | $19 |
| 7 | Inworld Realtime TTS-2 | 1187 ±17 | $20.83 |
| 8 | Cartesia Sonic 3.6 | 1149 ±16 | $49 |
| 11 | MiniMax Speech 2.8 Turbo | 1085 ±16 | $60 |
| 15 | MiniMax Speech 2.8 HD | 1069 ±16 | $100 |
| 18 | Gemini 3.8 Flash-Lite TTS | 1018 ±15 | $11.03 |
| 22 | Fish Audio S2.1 Pro | 1002 ±19 | $15 |

- In the Entertainment category, closest to game characters, the order is Seed 1565 ±75, MOSS 1459 ±62, Eleven v4 1355 ±40, Eleven v4 Turbo 1326 ±39, LingX 1300 ±44, Qwen Flash 1269 ±47. The samples are small, and Qwen's and Eleven v4's ranges just overlap.
- Not ranked on the Mandarin board: Qwen-Audio-3.1-TTS-Plus, Azure, OpenAI, Hume, Google Chirp.
- English, using each vendor's own voices: Qwen-Audio-3.1-TTS-Plus is first at 1367 ±17; Eleven v4 is 1344 ±13. https://artificialanalysis.ai/text-to-speech/leaderboard/provider-voice

### Characters with more than one reading, and tones

- An Interspeech 2026 benchmark tested 17 open-source speech systems. The best read 82.02% of multi-reading characters correctly; Qwen3-TTS got 79.66%. It tested no commercial service, and the sentences were chosen to be hard. https://www.isca-archive.org/interspeech_2026/lu26_interspeech.pdf
- A June 2026 benchmark of news-style text put ByteDance's older Seed TTS 2.0 first (0.879), then Azure (0.756), Google Chirp 3 HD (0.604), MiniMax 2.8 HD (0.548) and Alibaba CosyVoice v3 Plus (0.472). It tests numbers and abbreviations, excludes tone errors, and none of the models recommended here were in it. https://arxiv.org/html/2606.24714
- I found no independent tone-accuracy test of Seed 3.0, Qwen-Audio-3.1 or Eleven v4.

## The three real candidates

| | Qwen-Audio-3.1 | Eleven v4 | Seed TTS 3.0 |
|---|---|---|---|
| Original voice from a text description | Yes, but documented for the Beijing region only [1][2] | Yes, Voice Design v4 [5] | In the Chinese documentation [8]; absent from the international API list [9] |
| Built-in voices | Flash has a long list including children, teenagers and character types, but most are Beijing-only. The Plus list shows 4 flagship voices [16] | Over 10,000 community voices [5] | Over 1,000 [17] |
| Acting control | Written instructions, plus emotion and sound tags [3] | Audio tags such as [whispering] [6] | 82 tags for emotion, delivery and sounds [10] |
| Forcing a correct Chinese reading | Yes, a pinyin override [4] | Not checked | Not checked |
| Rights to the audio | Alibaba claims no ownership of output; use is allowed if lawful and within its rules [7] | Customer keeps rights; paid plans include commercial use [11] | Customer owns output as between the two parties [12] |
| Price | Plus: $0.30 per 10,000 characters in Singapore, $0.20 in Beijing. Flash: billed by tokens [13] | $0.08 per 1,000 characters [14] | $20 per 1M characters [15] |

In the terms I read for these three, nothing forbids shipping finished audio files inside a game, and nothing expressly permits it for speech either. Get this confirmed in writing before production.

Sources:
1. https://www.alibabacloud.com/help/en/model-studio/voice-design-user-guide (lists "China (Beijing)" only; names game character voiceover as a use)
2. https://www.alibabacloud.com/help/en/model-studio/voice-design-api-references (Beijing endpoint only)
3. https://help.aliyun.com/en/model-studio/tts-model
4. https://www.alibabacloud.com/help/en/model-studio/qwen-audio-tts-http-api (`hot_fix`: "Supply a Pinyin pronunciation to correct how a word sounds")
5. https://elevenlabs.io/docs/overview/capabilities/voices
6. https://elevenlabs.io/docs/overview/capabilities/text-to-speech/eleven-v4.md
7. https://www.alibabacloud.com/help/en/legal/latest/alibaba-cloud-international-website-product-terms-of-service-v-3-8-0 (section 4.48.1(e))
8. https://docs.volcengine.com/docs/doubao-voice/seed-tts-3-0-intro?lang=zh
9. https://docs.byteplus.com/en/docs/byteplusvoice/seed-tts-3-0-intro
10. https://docs.byteplus.com/en/docs/byteplusvoice/seed-tts-3
11. https://elevenlabs.io/terms-of-use and https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform
12. https://docs.byteplus.com/en/docs/legal/AI-Services-terms (section 2.1)
13. https://www.alibabacloud.com/help/en/model-studio/model-pricing (26 Dec 2026)
14. https://elevenlabs.io/pricing/api
15. https://docs.byteplus.com/en/docs/byteplusvoice/TTS_Billing
16. https://help.aliyun.com/en/model-studio/qwen-audio-tts-voice-list
17. https://www.ithome.com/1/034/953.htm (news report of the launch, 1 Dec 2026)

## Why Qwen first

1. It ties Eleven v4 on the Mandarin board without ElevenLabs' under-18 approval step.
2. The pinyin override lets a reviewer fix a wrong reading, which a language-learning game needs.
3. Plus leads the English board, so one vendor can cover both cities.

Its main weakness is that text-described voices are documented only for the Beijing region. A possible way round it is to invent the voice with an open Apache-2.0 model, as in the samples here, and register that synthetic clip as a custom voice. I have not tested this.

## Why not the others

- **MOSS-TTS-2.0-Pro-Preview:** second for Mandarin and very cheap, but it is a preview whose snapshot is dated 15 Dec 2026. Voice design is a separate model. https://platform.moss.cn/en/docs/models/moss-tts-2.0-pro-preview
- **MiniMax, Google, Fish Audio:** well behind on the Mandarin board above. Google also has the under-18 clause.
- **Inworld:** led Mandarin in September 2026, now seventh.
- **Azure, OpenAI, Hume:** no Mandarin ranking on this board.
- **Open models (VoxCPM2, Qwen3-TTS):** both are Apache-2.0, so audio can be made offline with no vendor contract. Good for prototypes. Neither is on the Mandarin board.
  - https://huggingface.co/openbmb/VoxCPM2
  - https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign

## Cost of 10,000 lines averaging 12 Chinese characters

Alibaba and BytePlus count each Chinese character as two. I assumed two punctuation marks a line, giving 260,000 billed characters.

| Service | One take of everything | Three takes |
|---|---|---|
| Qwen-Audio-3.1-TTS-Plus, Singapore | about $7.80 | about $23 |
| Qwen-Audio-3.1-TTS-Flash, at Artificial Analysis's $1.56 estimate | under $1 | about $1 |
| Seed TTS 3.0, before tags | about $5.20 | about $16 |
| Eleven v4, if a Chinese character counts as one (not verified) | about $11 | about $34 |
| Eleven v4, if it counts as two | about $21 | about $62 |

This is a one-time cost, because players never trigger new generation. Human review will cost far more than generation. At an assumed 20 to 30 seconds a line, one full listen takes about 55 to 85 hours.

## Not verified

- Whether any other Alibaba policy restricts children's products.
- Whether a US company can use Alibaba's Beijing region for voice design. US customers contract with Alibaba Cloud US LLC, according to the Membership Agreement.
- Whether BytePlus's US exclusion covers speech. Its terms say "BytePlus Model Services are not available in the United States", but list speech separately. https://docs.byteplus.com/en/docs/legal/docs-service-specific-terms
- How any of these services sound. I compared rankings and documents and did not call their APIs.
