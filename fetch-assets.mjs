// Fetch the end card from the current official manifest and verify its bytes.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

await mkdir(new URL('./assets/', import.meta.url), { recursive: true });
async function download(url, filename, expectedHash) {
  // curl honours the recording environment's HTTP proxy and TLS setup.
  const bytes = execFileSync('curl', ['--fail', '--location', '--silent', '--show-error', url],
    { maxBuffer: 16 * 1024 * 1024 });
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  if (expectedHash && sha256 !== expectedHash) throw new Error(`Hash mismatch: ${filename}`);
  await writeFile(new URL(`./assets/${filename}`, import.meta.url), bytes);
  return { url, filename, bytes: bytes.length, sha256 };
}
const manifestRecord = await download('https://make.fun/press/manifest.json', 'press-manifest.json');
const manifest = JSON.parse(await readFile(
  new URL('./assets/press-manifest.json', import.meta.url), 'utf8'));
const card = manifest.referral_card.files.find(item => item.path === 'referral-card/9x16/makefun-card-9x16.png');
if (!card || card.width !== 1080 || card.height !== 1920) throw new Error('Expected 9:16 card missing');
const records = [manifestRecord, await download(card.url, 'makefun-card-9x16.png', card.sha256)];
records.push(await download('https://raw.githubusercontent.com/JetBrains/JetBrainsMono/master/fonts/ttf/JetBrainsMono-Bold.ttf', 'JetBrainsMono-Bold.ttf'));
records.push(await download('https://raw.githubusercontent.com/JetBrains/JetBrainsMono/master/OFL.txt', 'JetBrainsMono-OFL.txt'));
await writeFile(new URL('./assets/provenance.json', import.meta.url), JSON.stringify({
  edition: manifest.edition, referralCode: 'te67nat9', files: records,
  field: manifest.referral_card.fields['9:16']
}, null, 2) + '\n');
console.log(JSON.stringify(records, null, 2));
