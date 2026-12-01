import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchChromium } from './chromium.mjs';

await mkdir('evidence', { recursive: true });
const browser = await launchChromium('game-check', 900, 1160);
try {
  await browser.open('game.html', '?capture=1&demo=1', 'Boolean(window.bugBreaker)');
  const initial = await browser.evaluate('bugBreaker.snapshot()');
  const tenSeconds = await browser.evaluate('bugBreaker.advanceTo(10); bugBreaker.snapshot()');
  assert(tenSeconds.hits >= 5, 'Autoplay must visibly destroy several bricks');
  assert(tenSeconds.paddleHits >= 2, 'Autoplay must catch the ball more than once');
  assert(tenSeconds.wallHits >= 1, 'Real wall collisions must occur');
  assert(tenSeconds.score > 0 && tenSeconds.bugsLeft < initial.bugsLeft);
  assert.equal(tenSeconds.lives, 3, 'The filmed demo should survive');
  await writeFile('evidence/game-browser.png', await browser.screenshot());
  const longRun = await browser.evaluate('bugBreaker.advanceTo(90); bugBreaker.snapshot()');
  assert(longRun.hits > tenSeconds.hits, 'The game must continue after the filmed segment');
  await browser.evaluate('bugBreaker.reset(); bugBreaker.setDemo(false)');
  await browser.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight' });
  const moved = await browser.evaluate('bugBreaker.advanceTo(0.15); bugBreaker.snapshot()');
  await browser.call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight' });
  assert(moved.paddleX > 550, 'Actual keyboard input must move the paddle');
  await browser.call('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space' });
  const paused = await browser.evaluate('bugBreaker.advanceTo(1); bugBreaker.snapshot()');
  assert.equal(paused.time, moved.time, 'Pause must freeze physics');
  assert.equal(paused.paused, true);
  await browser.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'r', code: 'KeyR' });
  const restarted = await browser.evaluate('bugBreaker.snapshot()');
  assert.equal(restarted.score, 0); assert.equal(restarted.time, 0); assert.equal(restarted.lives, 3);
  await browser.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight' });
  const unfocused = await browser.evaluate('dispatchEvent(new Event("blur")); bugBreaker.advanceTo(0.1); bugBreaker.snapshot()');
  assert.equal(unfocused.paddleX, 450, 'Losing focus must release held keys');
  assert.equal(browser.pageErrors.length, 0, 'No browser script exceptions');
  const result = { passed: true, initial, tenSeconds, longRun,
    keyboardPaddleX: moved.paddleX, pauseVerified: true, restartVerified: true, focusReleaseVerified: true,
    browserExceptions: browser.pageErrors };
  await writeFile('evidence/game-checks.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
} finally { await browser.close(); }
