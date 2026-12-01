// Render each film frame in Chromium, then encode that stream with ffmpeg.
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import { launchChromium } from './chromium.mjs';

await mkdir('.build', { recursive: true }); await mkdir('evidence', { recursive: true });
execFileSync('python3', ['prepare-card.py'], { stdio: 'inherit', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
const source = await readFile('game.html', 'utf8');
const sourceHash = createHash('sha256').update(source).digest('hex');
const browser = await launchChromium('film');
const stats = [], previews = new Set([78, 180, 501]);
let encoder;
try {
  await browser.open('film.html', '', 'Boolean(window.prepareFilm && document.querySelector("#engine").contentWindow.bugBreaker)');
  await browser.evaluate(`prepareFilm(${JSON.stringify(source)})`);
  if (process.argv.includes('--preview')) {
    for (const frame of previews) {
      const png = Buffer.from(await browser.evaluate(`renderFilmFrame(${frame})`), 'base64');
      await writeFile(`.build/preview-${frame}.png`, png);
    }
    await browser.close();
    console.log('Preview frames ready in .build/');
    process.exit(0);
  }
  encoder = spawn('ffmpeg', [
    '-hide_banner', '-loglevel', 'warning', '-y', '-f', 'image2pipe', '-framerate', '30', '-vcodec', 'png', '-i', 'pipe:0',
    '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-profile:v', 'high', '-level:v', '4.1',
    '-pix_fmt', 'yuv420p', '-r', '30', '-fps_mode', 'cfr', '-frames:v', '810', '-threads', '4',
    '-movflags', '+faststart', '-metadata', 'title=BUG BREAKER — one prompt, one playable game',
    '-metadata', 'comment=Created in this recorded agent session; real Chromium canvas gameplay; official make.fun referral card.',
    'video.mp4'
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let encoderErrors = '';
  encoder.stderr.on('data', bytes => { encoderErrors += bytes.toString(); });
  const encoded = once(encoder, 'close');
  const cards = await Promise.all(Array.from({ length: 9 }, (_, i) => readFile(`.build/card-${i}.png`)));
  for (let frame = 0; frame < 810; frame++) {
    let png;
    if (frame < 630) {
      png = Buffer.from(await browser.evaluate(`renderFilmFrame(${frame})`), 'base64');
      if (frame >= 330 && (frame - 330) % 15 === 0) {
        stats.push({ videoTime: frame / 30, ...await browser.evaluate('document.querySelector("#engine").contentWindow.bugBreaker.snapshot()') });
      }
    } else {
      const n = Math.min(8, Math.max(0, Math.floor((frame - 630 - 12) / 3) + 1));
      png = cards[n];
    }
    if (previews.has(frame)) await writeFile(`.build/preencode-${frame}.png`, png);
    if (!encoder.stdin.write(png)) await once(encoder.stdin, 'drain');
    if (frame % 60 === 0) console.log(`Rendered ${frame}/810 frames (${(frame / 30).toFixed(1)}s)`);
  }
  const finalState = await browser.evaluate('document.querySelector("#engine").contentWindow.bugBreaker.snapshot()');
  if (browser.pageErrors.length) throw new Error(JSON.stringify(browser.pageErrors));
  encoder.stdin.end();
  const [code] = await encoded;
  if (code !== 0) throw new Error(`ffmpeg failed: ${code}\n${encoderErrors}`);
  const capture = { source: 'game.html', sourceSha256: sourceHash, renderer: 'Chromium 140 / actual game canvas',
    fps: 30, videoFrames: 810, simulationSubstepSeconds: 1 / 240, actualGameplaySeconds: 10,
    finalState, samples: stats, browserExceptions: browser.pageErrors };
  await writeFile('evidence/gameplay-capture.json', JSON.stringify(capture, null, 2) + '\n');
  console.log('Render complete: video.mp4');
} finally {
  if (encoder && encoder.exitCode === null) encoder.kill('SIGTERM');
  await browser.close();
}
