#!/usr/bin/env node
/**
 * Generates RingSide GM native launcher icons and dark #0B0E14 splash screens
 * for Capacitor Android and iOS projects using sharp (no extra dependencies).
 *
 * Usage:
 *   node scripts/sync-native-icons.mjs
 *   node scripts/sync-native-icons.mjs --platform android
 *   node scripts/sync-native-icons.mjs --platform ios
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const BG_COLOR = { r: 11, g: 14, b: 20, alpha: 1 }; // #0B0E14
const argIdx = process.argv.indexOf('--platform');
const platformFilter = argIdx !== -1 ? process.argv[argIdx + 1] : 'all';

const ICON_SRC = path.join(ROOT, 'public', 'pwa-512x512.png');
const MASKABLE_SRC = path.join(ROOT, 'public', 'pwa-maskable-512x512.png');
const LOGO_SRC = path.join(ROOT, 'src', 'assets', 'images', 'brand_mark.png');

function resolveIconSource() {
  if (fs.existsSync(ICON_SRC)) return ICON_SRC;
  if (fs.existsSync(LOGO_SRC)) return LOGO_SRC;
  throw new Error(`No icon source found (${ICON_SRC} or ${LOGO_SRC})`);
}

async function ensureSquareIcon(src, dest, size, { flatten = false, paddingPct = 0 } = {}) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const innerSize = Math.max(1, Math.round(size * (1 - paddingPct * 2)));
  const resized = await sharp(src)
    .resize(innerSize, innerSize, { fit: 'cover' })
    .toBuffer();

  let pipeline = sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: BG_COLOR,
    },
  }).composite([{ input: resized, gravity: 'center' }]);

  if (flatten) {
    pipeline = pipeline.flatten({ background: { r: 11, g: 14, b: 20 } }).removeAlpha();
  }
  await pipeline.png({ compressionLevel: 9 }).toFile(dest);
}

async function ensureRoundIcon(src, dest, size) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const square = await sharp(src)
    .resize(size, size, { fit: 'cover' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Apply crisp circular alpha mask in raw pixels (Zero-SVG)
  const { data, info } = square;
  const cx = (info.width - 1) / 2;
  const cy = (info.height - 1) / 2;
  const r = Math.min(info.width, info.height) / 2;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist > r) {
        data[(y * info.width + x) * info.channels + 3] = 0;
      } else if (dist > r - 1) {
        const edgeAlpha = Math.max(0, Math.min(1, r - dist));
        const idx = (y * info.width + x) * info.channels + 3;
        data[idx] = Math.round(data[idx] * edgeAlpha);
      }
    }
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
    .png({ compressionLevel: 9 })
    .toFile(dest);
}

async function ensureSplash(src, dest, width, height) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const markSize = Math.round(Math.min(width, height) * 0.3);
  const mark = await sharp(src)
    .resize(markSize, markSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: BG_COLOR,
    },
  })
    .composite([{ input: mark, gravity: 'center' }])
    .flatten({ background: { r: 11, g: 14, b: 20 } })
    .png({ compressionLevel: 9 })
    .toFile(dest);
}

async function syncAndroid() {
  const resDir = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
  if (!fs.existsSync(resDir)) {
    console.log('SKIP android: android/app/src/main/res not found.');
    return;
  }
  const iconSrc = resolveIconSource();
  const fgSrc = fs.existsSync(MASKABLE_SRC) ? MASKABLE_SRC : iconSrc;
  const splashSrc = fs.existsSync(LOGO_SRC) ? LOGO_SRC : iconSrc;

  const mipmaps = [
    { dir: 'mipmap-mdpi', launcher: 48, foreground: 108 },
    { dir: 'mipmap-hdpi', launcher: 72, foreground: 162 },
    { dir: 'mipmap-xhdpi', launcher: 96, foreground: 216 },
    { dir: 'mipmap-xxhdpi', launcher: 144, foreground: 324 },
    { dir: 'mipmap-xxxhdpi', launcher: 192, foreground: 432 },
  ];

  for (const m of mipmaps) {
    const outDir = path.join(resDir, m.dir);
    await ensureSquareIcon(iconSrc, path.join(outDir, 'ic_launcher.png'), m.launcher, {
      flatten: true,
    });
    await ensureRoundIcon(iconSrc, path.join(outDir, 'ic_launcher_round.png'), m.launcher);
    await ensureSquareIcon(fgSrc, path.join(outDir, 'ic_launcher_foreground.png'), m.foreground, {
      paddingPct: 0.12,
    });
  }

  // Update adaptive icon background color to #0B0E14
  const bgValuesPath = path.join(resDir, 'values', 'ic_launcher_background.xml');
  if (fs.existsSync(bgValuesPath)) {
    fs.writeFileSync(
      bgValuesPath,
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0B0E14</color>\n</resources>\n`,
      'utf8'
    );
  }

  // Replace default Capacitor splash screens with dark #0B0E14 brand splashes
  const splashes = [
    { dir: 'drawable', w: 480, h: 320 },
    { dir: 'drawable-land-mdpi', w: 480, h: 320 },
    { dir: 'drawable-land-hdpi', w: 800, h: 480 },
    { dir: 'drawable-land-xhdpi', w: 1280, h: 720 },
    { dir: 'drawable-land-xxhdpi', w: 1600, h: 960 },
    { dir: 'drawable-land-xxxhdpi', w: 1920, h: 1280 },
    { dir: 'drawable-port-mdpi', w: 320, h: 480 },
    { dir: 'drawable-port-hdpi', w: 480, h: 800 },
    { dir: 'drawable-port-xhdpi', w: 720, h: 1280 },
    { dir: 'drawable-port-xxhdpi', w: 960, h: 1600 },
    { dir: 'drawable-port-xxxhdpi', w: 1280, h: 1920 },
  ];
  for (const s of splashes) {
    const target = path.join(resDir, s.dir, 'splash.png');
    await ensureSplash(splashSrc, target, s.w, s.h);
  }

  console.log('OK android: launcher icons (5 densities) & dark #0B0E14 splash screens synced.');
}

async function syncIos() {
  const assetsDir = path.join(ROOT, 'ios', 'App', 'App', 'Assets.xcassets');
  if (!fs.existsSync(assetsDir)) {
    console.log('SKIP ios: ios/App/App/Assets.xcassets not found.');
    return;
  }
  const iconSrc = resolveIconSource();
  const splashSrc = fs.existsSync(LOGO_SRC) ? LOGO_SRC : iconSrc;

  // Apple/Xcode requires a 1024x1024 opaque RGB PNG with zero alpha channel.
  const appIconDir = path.join(assetsDir, 'AppIcon.appiconset');
  fs.mkdirSync(appIconDir, { recursive: true });
  await ensureSquareIcon(iconSrc, path.join(appIconDir, 'AppIcon-512@2x.png'), 1024, {
    flatten: true,
  });
  fs.writeFileSync(
    path.join(appIconDir, 'Contents.json'),
    `${JSON.stringify(
      {
        images: [
          {
            filename: 'AppIcon-512@2x.png',
            idiom: 'universal',
            platform: 'ios',
            size: '1024x1024',
          },
        ],
        info: {
          author: 'xcode',
          version: 1,
        },
      },
      null,
      2
    )}\n`,
    'utf8'
  );

  // Dark #0B0E14 splash screens (2732x2732 universal Capacitor set)
  const splashDir = path.join(assetsDir, 'Splash.imageset');
  if (fs.existsSync(splashDir)) {
    for (const name of [
      'splash-2732x2732.png',
      'splash-2732x2732-1.png',
      'splash-2732x2732-2.png',
    ]) {
      await ensureSplash(splashSrc, path.join(splashDir, name), 2732, 2732);
    }
  }

  console.log('OK ios: 1024x1024 opaque AppIcon & dark #0B0E14 Splash imageset synced.');
}

async function main() {
  if (platformFilter === 'all' || platformFilter === 'android') {
    await syncAndroid();
  }
  if (platformFilter === 'all' || platformFilter === 'ios') {
    await syncIos();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
