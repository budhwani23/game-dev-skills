import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const RAW_DIR = path.resolve('assets/audio/raw');
const OUT_DIR = path.resolve('assets/audio');
const AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac']);

fs.mkdirSync(OUT_DIR, { recursive: true });

if (!fs.existsSync(RAW_DIR)) {
    console.log(`No raw audio directory found at ${RAW_DIR}. Nothing to clean.`);
    process.exit(0);
}

const files = fs
    .readdirSync(RAW_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile() && AUDIO_EXTS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort();

if (files.length === 0) {
    console.log(`No raw audio files found in ${RAW_DIR}. Nothing to clean.`);
    process.exit(0);
}

const probe = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
if (probe.error || probe.status !== 0) {
    console.error('ERROR: ffmpeg is not installed or not available on PATH.');
    process.exit(1);
}

let failures = 0;
for (const fileName of files) {
    const inputPath = path.join(RAW_DIR, fileName);
    const stem = path.basename(fileName, path.extname(fileName));
    const outputPath = path.join(OUT_DIR, `${stem}.mp3`);

    console.log(`Cleaning ${fileName} -> assets/audio/${stem}.mp3`);
    const result = spawnSync(
        'ffmpeg',
        [
            '-y',
            '-i',
            inputPath,
            '-ac',
            '1',
            '-af',
            'silenceremove=start_periods=1:start_threshold=-40dB,loudnorm',
            '-b:a',
            '96k',
            outputPath,
        ],
        { stdio: 'inherit' }
    );

    if (result.error || result.status !== 0) {
        console.error(`ERROR: ffmpeg failed for ${fileName}`);
        failures += 1;
    }
}

if (failures > 0) {
    console.error(`FAIL: ${failures} audio file(s) failed to process.`);
    process.exit(1);
}

console.log(`PASS: Cleaned ${files.length} audio file(s) into assets/audio/.`);
process.exit(0);
