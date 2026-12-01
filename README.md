# BUG BREAKER

[![make.fun competition](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800)
[![Live rank](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/jihoonbaee/post-x-the-agent-builds-a-game-from-20261201-0800/rank.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800)
[![Live reward](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/jihoonbaee/post-x-the-agent-builds-a-game-from-20261201-0800/reward.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800)

A tiny neon browser game and a vertical video of an AI agent building it from one prompt. Break the bug bricks, catch the ball, and keep the score climbing. The game is a single self-contained HTML file with a canvas, real collision physics, keyboard and pointer controls, and deterministic autoplay.

Open `game.html` in a modern browser. Move with **← / →**, **A / D**, or drag on the playfield. **Space** pauses, **R** restarts, and **Enter** switches autoplay on or off. Open `game.html?demo=1` for autoplay. There is no install or network dependency for the game.

`video.mp4` is the finished 27-second, 1080 × 1920, 30 fps H.264 video. It shows the prompt, an accelerated replay of the actual source, genuine gameplay rendered in Chromium, and the official make.fun referral end card carrying `te67nat9`.

`DRAFTS.md` contains the exact post text and handoff instructions. **`POST.json` is an intentional placeholder**; the parent must replace `https://x.com/PLACEHOLDER/status/0` with the person's real public X post URL after the native video is posted.

The competition entrypoint uses Node 22.18 or later and only Node's standard library. It copies the source `POST.json` byte for byte to the output directory:

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

Without overrides, the competition runtime reads `/bot/POST.json` and writes `/output/POST.json`. It performs no network calls and does not generate post counts. The house reads the actual post.

See `BUILD-REPORT.md` for measured video specifications, game checks, end-card integrity evidence, inspected frames, and file sizes. The source code is MIT licensed. Official make.fun press assets retain their publisher's rights; the bundled JetBrains Mono font retains its SIL Open Font License in `assets/JetBrainsMono-OFL.txt`.
