# BUG BREAKER build report

## Game

**BUG BREAKER** is a single-file neon Breakout game in `game.html`. The player guides a paddle with arrow keys, A/D, or pointer drag to keep a ball in play and break 24 bug-shaped bricks. It includes score, lives, combos, particles, pause/restart controls, and deterministic autoplay.

`node verify-game.mjs` passed. The Chromium run verified gameplay through 90 seconds, keyboard paddle movement, pause freezing physics, restart, and releasing held keys on blur; there were no browser exceptions. At 10 seconds autoplay had scored 1,600, hit 14 bricks, caught the ball 11 times, registered 5 wall hits, cleared 14 bugs, and retained all 3 lives. Results are in `evidence/game-checks.json` and `evidence/game-browser.png`.

## Film structure

| Time | Section |
| --- | --- |
| 00:00–00:03 | Hook and the one-sentence prompt types onto the screen. |
| 00:03–00:11 | Accelerated, syntax-colored excerpts from the actual `game.html` source appear in three sections: game state, movement/collisions, and controls/autoplay. |
| 00:11–00:21 | Actual `game.html` canvas gameplay runs in Chromium with autoplay. The ball, paddle, score, brick count, and particle effects change during the capture. |
| 00:21–00:27 | The official 9:16 make.fun press-pack end-card still holds for six seconds. The referral code types into its field and is fully visible at the end. |

The official card source is `assets/makefun-card-9x16.png` from the press-pack manifest. `prepare-card.py` types `te67nat9` into the designated field; its pixel check reports zero changed pixels outside that field (`evidence/card-pixel-check.json`). The final card image is `evidence/referral-card-with-code.png`.

## Video specifications

Measured with `ffprobe` on `/tmp/post-x-game/video.mp4`:

- Container: MP4
- Resolution/aspect: 1080 × 1920, 9:16
- Video codec: H.264 High, level 4.1
- Pixel format: `yuv420p`
- Frame rate: 30/1 fps constant; 810 frames
- Duration: 27.000 seconds
- File size: 1,962,662 bytes (about 1.96 MB / 1.87 MiB)
- Audio: silent by design; the file has no audio stream
- SHA-256: `28be357f49f016f4b7afcfede10f9fb994a8ad19f3809e618cdc457f9ac768ce`

## Frame and motion inspection

The extracted frames below were opened and visually checked. All sections show the intended content; none is blank or frozen.

- Prompt: `evidence/frame-prompt.png` (00:01, typing) and `evidence/frame-prompt-complete.png` (00:02.7, full prompt).
- Source/build: `evidence/frame-code.png` (00:05.5), `evidence/frame-code-moving.png` (00:07.5), and `evidence/frame-code-end.png` (00:09.5). They show readable, changing excerpts from the game source.
- Gameplay: `evidence/frame-gameplay-a.png` (00:14) shows score 00400 and 20/24 bugs left; `evidence/frame-gameplay-b.png` (00:18.5) shows score 01300 and 13/24 bugs left. The ball and paddle are in different positions and bricks have disappeared. `evidence/gameplay-capture.json` records the actual Chromium game canvas, with 14 brick hits, 10 paddle catches, 5 wall hits, and all 3 lives retained by the end of the filmed gameplay segment; no browser exceptions occurred.
- End card: `evidence/frame-card-typing.png` (00:22) shows the code being typed; `evidence/frame-card-final.png` (00:26.5) clearly shows the complete `te67nat9` referral code on the official card.

## `main.ts` test

Copied `main.ts` into a temporary test repository with a dummy `POST.json` URL (`https://x.com/tester/status/1234567890`) and ran `node main.ts` twice using the temporary repository/output environment paths. Both runs exited 0 and copied the exact 48-byte `POST.json` to the temporary output directory; both output copies were byte-identical. The workdir `POST.json` remains the original placeholder: `https://x.com/PLACEHOLDER/status/0`.

## Post text to hand to the user

```text
One prompt. One tiny game. Watch my AI agent build BUG BREAKER, then clear the bugs.

What should it build next?
Come build on @makefunai: https://make.fun/r/te67nat9
makefun-sofa-lodge-fig
```

Upload `/tmp/post-x-game/video.mp4` as the native video with this text. `README.md` and `LICENSE` were left unchanged; the README retains its three live make.fun badges and the license starts with `SPDX-License-Identifier: MIT`.
