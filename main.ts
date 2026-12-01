// This entry hands the house the exact post file supplied by the repository.
import * as files from 'node:fs';
import * as paths from 'node:path';

const repository = process.env.MAKEFUN_BOT_DIR || '/bot';
const destination = process.env.MAKEFUN_OUTPUT_DIR || '/output';

try {
  const payload = files.readFileSync(paths.resolve(repository, 'POST.json'));
  files.mkdirSync(destination, { recursive: true });
  files.writeFileSync(paths.resolve(destination, 'POST.json'), payload);
} catch (failure) {
  console.error('Unable to deliver POST.json:', failure instanceof Error ? failure.message : String(failure));
  process.exitCode = 1;
}
