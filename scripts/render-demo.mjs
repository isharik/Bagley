/** Free, reproducible annotated walkthrough from actual browser captures. No invented UI. */
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
const ffmpeg = process.env.FFMPEG_BIN ?? 'ffmpeg';
const root = resolve('.');
const scratch = await mkdtemp(join(tmpdir(), 'bagley-video-'));
const font =
  process.env.BAGLEY_VIDEO_FONT ??
  (process.platform === 'win32'
    ? join(process.env.WINDIR ?? 'C:/Windows', 'Fonts/segoeui.ttf')
    : '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf');
await copyFile(font, join(scratch, 'ui.ttf'));
const scenes = [
  [
    'home-hero.jpg',
    'BAGLEY / Independent promises. One shared outcome.',
    'Funding, permissions, and publication commit together on Gno.land.',
    10,
  ],
  [
    'agreement-draft.jpg',
    'DEFINE / One exact set of terms',
    'Actual local rehearsal: named participants, exact funding, role, and expiry.',
    10,
  ],
  [
    'agreement-ready.jpg',
    'AUTHORIZE / Everyone keeps control',
    'Three approvals and the reserved deposit make this rehearsal agreement ready.',
    10,
  ],
  [
    'agreement-rollback.jpg',
    'FAILURE / No partial outcome',
    'The final effect rejects. Payment, access, and publication remain uncommitted.',
    12,
  ],
  [
    'agreement-executed.jpg',
    'COMMIT / All three effects together',
    'The local rehearsal completes. These screens are explicitly a simulation.',
    10,
  ],
  [
    'onyx-executed.jpg',
    'LIVE ONYX / Confirmed execution at block 1615366',
    'Real signed transactions: 1 testnet GNOT, maintainer role, and publication.',
    14,
  ],
];
function run(args) {
  const result = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    cwd: scratch,
    windowsHide: true,
    encoding: 'utf8',
  });
  if (result.error || result.status !== 0) throw new Error(result.error?.message ?? result.stderr);
}
for (let i = 0; i < scenes.length; i++) {
  const [file, title, subtitle, duration] = scenes[i];
  await writeFile(join(scratch, `title-${i}.txt`), title);
  await writeFile(join(scratch, `subtitle-${i}.txt`), subtitle);
  // Pan actual full-page captures at readable width, with captions identifying the mode.
  const filter = `scale=1440:-2,pad=1440:max(820\\,ih):0:0:color=0xfcfcfa,crop=1440:820:0:'min(ih-oh,(ih-oh)*t/${duration})',pad=1440:1000:0:0:color=0x17252e,drawtext=fontfile=ui.ttf:textfile=title-${i}.txt:fontcolor=white:fontsize=29:x=48:y=863,drawtext=fontfile=ui.ttf:textfile=subtitle-${i}.txt:fontcolor=0xcbd9dc:fontsize=22:x=48:y=916,format=yuv420p`;
  run([
    '-loop',
    '1',
    '-i',
    resolve(root, 'docs/images', file),
    '-t',
    String(duration),
    '-vf',
    filter,
    '-r',
    '24',
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '21',
    join(scratch, `scene-${i}.mp4`),
  ]);
}
await writeFile(
  join(scratch, 'scenes.txt'),
  scenes.map((_, i) => `file 'scene-${i}.mp4'`).join('\n'),
);
await mkdir(resolve(root, 'docs'), { recursive: true });
run([
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  'scenes.txt',
  '-c',
  'copy',
  '-movflags',
  '+faststart',
  resolve(root, 'docs/demo.mp4'),
]);
console.log('Rendered docs/demo.mp4 (66 seconds, annotated actual browser captures).');
