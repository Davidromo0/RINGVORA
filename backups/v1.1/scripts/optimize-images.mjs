import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const IMAGES_DIR = path.resolve(process.cwd(), 'src/assets/images');
const MAX_SIDE = 1200;
const QUALITY = 82;

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    } else if (entry.isFile() && /\.(jpe?g|png)$/i.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

async function run() {
  if (!fs.existsSync(IMAGES_DIR)) {
    console.error(`Directory not found: ${IMAGES_DIR}`);
    process.exit(1);
  }

  const targets = walk(IMAGES_DIR).sort();
  if (targets.length === 0) {
    console.log('No JPG/PNG images left to convert in src/assets/images/.');
    return;
  }

  let converted = 0;
  let failed = 0;
  let bytesBefore = 0;
  let bytesAfter = 0;

  for (const srcPath of targets) {
    const parsed = path.parse(srcPath);
    const outPath = path.join(parsed.dir, `${parsed.name}.webp`);
    const origSize = fs.statSync(srcPath).size;
    bytesBefore += origSize;

    try {
      const tmpPath = `${outPath}.tmp`;
      const meta = await sharp(srcPath).metadata();
      const needsResize =
        (meta.width && meta.width > MAX_SIDE) || (meta.height && meta.height > MAX_SIDE);

      let pipeline = sharp(srcPath);
      if (needsResize) {
        pipeline = pipeline.resize({
          width: MAX_SIDE,
          height: MAX_SIDE,
          fit: 'inside',
          withoutEnlargement: true,
        });
      }

      await pipeline
        .webp({
          quality: QUALITY,
          alphaQuality: 90,
          effort: 4,
        })
        .toFile(tmpPath);

      const newSize = fs.statSync(tmpPath).size;
      if (newSize <= 0) {
        fs.unlinkSync(tmpPath);
        throw new Error('Generated WebP is empty');
      }

      fs.renameSync(tmpPath, outPath);
      if (fs.existsSync(outPath) && fs.statSync(outPath).size === newSize) {
        fs.unlinkSync(srcPath);
      }

      bytesAfter += newSize;
      converted += 1;
      const pct = ((1 - newSize / origSize) * 100).toFixed(1);
      console.log(
        `OK ${path.relative(process.cwd(), srcPath)} -> .webp (${(origSize / 1024).toFixed(0)} KB -> ${(newSize / 1024).toFixed(0)} KB, -${pct}%)`
      );
    } catch (err) {
      failed += 1;
      console.error(`FAIL ${path.relative(process.cwd(), srcPath)}:`, err?.message ?? err);
    }
  }

  console.log('---');
  console.log(
    `Converted: ${converted}, Failed: ${failed}, Before: ${(bytesBefore / 1024 / 1024).toFixed(2)} MB, After: ${(bytesAfter / 1024 / 1024).toFixed(2)} MB`
  );
  if (failed > 0) {
    process.exit(1);
  }
}

run();
