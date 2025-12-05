import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const sourceIcon = path.join(rootDir, 'build', 'clarity_730px.png');
const outputDir = path.join(rootDir, 'build', 'appx');

const icons = [
  { name: 'StoreLogo.png', size: 50 },
  { name: 'Square44x44Logo.png', size: 44 },
  { name: 'Square150x150Logo.png', size: 150 },
  { name: 'Wide310x150Logo.png', width: 310, height: 150 },
  { name: 'Square310x310Logo.png', size: 310 },
];

async function generateIcons() {
  console.log('Generating APPX icons from:', sourceIcon);
  console.log('Output directory:', outputDir);

  for (const icon of icons) {
    const outputPath = path.join(outputDir, icon.name);

    if (icon.size) {
      // Square icon
      await sharp(sourceIcon)
        .resize(icon.size, icon.size, {
          fit: 'contain',
          background: { r: 26, g: 26, b: 46, alpha: 1 } // #1a1a2e
        })
        .png()
        .toFile(outputPath);
    } else {
      // Wide icon (310x150)
      await sharp(sourceIcon)
        .resize(icon.height, icon.height, { fit: 'contain' }) // First make it 150x150
        .extend({
          top: 0,
          bottom: 0,
          left: Math.floor((icon.width - icon.height) / 2),
          right: Math.ceil((icon.width - icon.height) / 2),
          background: { r: 26, g: 26, b: 46, alpha: 1 } // #1a1a2e
        })
        .png()
        .toFile(outputPath);
    }

    console.log(`✓ Generated: ${icon.name}`);
  }

  console.log('\nAll APPX icons generated successfully!');
}

generateIcons().catch(console.error);
