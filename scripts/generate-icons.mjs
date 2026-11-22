// Generates the home-screen app icons (PWA + iPhone) from one SVG.
// Run: node scripts/generate-icons.mjs  (needs `sharp`, which Next.js already installs)
import sharp from "sharp";

const ink = "#082429";
const gold = "#f3a92c";

// Book icon from src/components/icons.tsx (24-unit grid), drawn at `size` px inside a 512 canvas.
const svg = ({ rounded, size }) => {
  const scale = size / 24;
  const offset = (512 - size) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="${ink}"/>
  <g transform="translate(${offset} ${offset}) scale(${scale})" fill="none" stroke="${gold}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M2 5c3-1.3 6.5-1.3 10 1 3.5-2.3 7-2.3 10-1v14c-3-1.3-6.5-1.3-10 1-3.5-2.3-7-2.3-10-1V5z"/>
    <path d="M12 6v14"/>
  </g>
</svg>`;
};

const out = [
  { file: "public/icon-192.png", px: 192, rounded: true, size: 300 },
  { file: "public/icon-512.png", px: 512, rounded: true, size: 300 },
  // Maskable: full-bleed background, artwork inside the 80% safe zone.
  { file: "public/icon-maskable-512.png", px: 512, rounded: false, size: 250 },
  // iPhone adds its own rounded corners.
  { file: "src/app/apple-icon.png", px: 180, rounded: false, size: 300 },
];

for (const o of out) {
  await sharp(Buffer.from(svg(o))).resize(o.px, o.px).png().toFile(o.file);
  console.log("wrote", o.file);
}
