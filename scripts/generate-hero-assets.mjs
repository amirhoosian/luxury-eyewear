/**
 * ONYX SHOP — LEGACY hero placeholder generator.
 *
 * The final hero assets in `public/images/hero/` are now real, licensed campaign
 * cutouts (see that folder's README). This script only reproduces the old
 * generated placeholders and WILL OVERWRITE the final assets if run. Do not run
 * it against the current tree; it is kept for reference/history only.
 *
 * Run (only if you intentionally want the placeholders back):
 *   node scripts/generate-hero-assets.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = resolve(root, "assets/hero-source");
const publicDir = resolve(root, "public/images/hero");

const defs = `
  <defs>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f6ecd0"/>
      <stop offset="0.22" stop-color="#dcc491"/>
      <stop offset="0.52" stop-color="#a8864a"/>
      <stop offset="0.76" stop-color="#dfc58b"/>
      <stop offset="1" stop-color="#7a5c2a"/>
    </linearGradient>
    <linearGradient id="goldSoft" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#efe6d4"/>
      <stop offset="0.3" stop-color="#d8c7a6"/>
      <stop offset="0.55" stop-color="#b39c72"/>
      <stop offset="0.78" stop-color="#e1d3b7"/>
      <stop offset="1" stop-color="#8e7750"/>
    </linearGradient>
    <linearGradient id="silver" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f7f8f6"/>
      <stop offset="0.24" stop-color="#d9ddda"/>
      <stop offset="0.52" stop-color="#929895"/>
      <stop offset="0.76" stop-color="#e6e9e6"/>
      <stop offset="1" stop-color="#6d7370"/>
    </linearGradient>
    <linearGradient id="blackFrame" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#414442"/>
      <stop offset="0.16" stop-color="#222423"/>
      <stop offset="0.62" stop-color="#0a0b0b"/>
      <stop offset="0.88" stop-color="#1b1d1c"/>
      <stop offset="1" stop-color="#2b2e2c"/>
    </linearGradient>
    <linearGradient id="tortoise" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7c5632"/>
      <stop offset="0.22" stop-color="#3b2415"/>
      <stop offset="0.45" stop-color="#8a5d34"/>
      <stop offset="0.7" stop-color="#24150c"/>
      <stop offset="0.88" stop-color="#5d3b20"/>
      <stop offset="1" stop-color="#2a180d"/>
    </linearGradient>
    <linearGradient id="lensSmoke" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#777d79"/>
      <stop offset="0.16" stop-color="#464b48"/>
      <stop offset="0.45" stop-color="#1e2120"/>
      <stop offset="0.75" stop-color="#0b0c0c"/>
      <stop offset="1" stop-color="#040505"/>
    </linearGradient>
    <linearGradient id="lensBrown" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8b7355"/>
      <stop offset="0.18" stop-color="#554231"/>
      <stop offset="0.5" stop-color="#241a11"/>
      <stop offset="0.8" stop-color="#0e0906"/>
      <stop offset="1" stop-color="#050403"/>
    </linearGradient>
    <linearGradient id="lensGreen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#677466"/>
      <stop offset="0.24" stop-color="#3d4b40"/>
      <stop offset="0.58" stop-color="#1b241e"/>
      <stop offset="0.84" stop-color="#0b100d"/>
      <stop offset="1" stop-color="#050706"/>
    </linearGradient>
    <radialGradient id="lensGlow" cx="0.28" cy="0.18" r="0.82">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.34"/>
      <stop offset="0.45" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.28"/>
    </radialGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.62"/>
      <stop offset="0.55" stop-color="#ffffff" stop-opacity="0.12"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
`;

function svg(inner, extraDefs = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 620" width="1000" height="620" role="img">
    ${defs}
    ${extraDefs}
    ${inner}
  </svg>`;
}

const aviatorLenses = `
  <path id="aviator-l" d="M 185 240 C 195 325 245 395 345 395 C 445 395 500 335 500 260 C 500 200 430 175 330 185 C 250 193 190 215 185 240 Z"/>
  <path id="aviator-r" d="M 815 240 C 805 325 755 395 655 395 C 555 395 500 335 500 260 C 500 200 570 175 670 185 C 750 193 810 215 815 240 Z"/>
`;

const aviator = svg(
  `
  <g fill="none" stroke="url(#gold)" stroke-linecap="round">
    <path d="M 190 255 C 140 250 108 234 76 214" stroke-width="9"/>
    <path d="M 810 255 C 860 250 892 234 924 214" stroke-width="9"/>
  </g>
  <g>
    <use href="#aviator-l" fill="url(#lensSmoke)" stroke="url(#gold)" stroke-width="10" stroke-linejoin="round"/>
    <use href="#aviator-r" fill="url(#lensSmoke)" stroke="url(#gold)" stroke-width="10" stroke-linejoin="round"/>
  </g>
  <g clip-path="url(#aviator-clip)" opacity="0.92">
    <use href="#aviator-l" fill="url(#lensGlow)"/>
    <use href="#aviator-r" fill="url(#lensGlow)"/>
    <path d="M 240 245 C 300 212 378 200 452 214" fill="none" stroke="url(#shine)" stroke-width="18" stroke-linecap="round"/>
    <path d="M 570 222 C 640 210 706 220 760 248" fill="none" stroke="url(#shine)" stroke-width="12" stroke-linecap="round"/>
  </g>
  <g fill="none" stroke="url(#gold)" stroke-linecap="round">
    <path d="M 232 204 C 390 168 610 168 768 204" stroke-width="8"/>
    <path d="M 414 228 Q 500 184 586 228" stroke-width="5"/>
    <path d="M 470 250 Q 500 236 530 250" stroke-width="4"/>
  </g>
  <g fill="url(#gold)" stroke="#6d4d1e" stroke-width="1.5">
    <circle cx="232" cy="204" r="4"/>
    <circle cx="768" cy="204" r="4"/>
  </g>
  `,
  `<clipPath id="aviator-clip">${aviatorLenses}</clipPath>`,
);

const wayfarer = svg(
  `
  <g fill="none" stroke="url(#blackFrame)" stroke-linecap="round">
    <path d="M 190 276 C 135 268 104 246 74 214" stroke-width="18"/>
    <path d="M 810 276 C 865 268 896 246 926 214" stroke-width="18"/>
  </g>
  <g>
    <path d="M 152 252 L 204 190 Q 262 164 472 184 L 488 332 Q 468 406 312 406 Q 188 398 158 330 Z" fill="url(#blackFrame)"/>
    <path d="M 848 252 L 796 190 Q 738 164 528 184 L 512 332 Q 532 406 688 406 Q 812 398 842 330 Z" fill="url(#blackFrame)"/>
  </g>
  <g>
    <path d="M 198 266 L 242 216 Q 286 198 446 210 L 458 326 Q 442 376 318 376 Q 216 370 196 320 Z" fill="url(#lensSmoke)"/>
    <path d="M 802 266 L 758 216 Q 714 198 554 210 L 542 326 Q 558 376 682 376 Q 784 370 804 320 Z" fill="url(#lensSmoke)"/>
  </g>
  <g clip-path="url(#wayfarer-clip)">
    <path d="M 198 266 L 242 216 Q 286 198 446 210 L 458 326 Q 442 376 318 376 Q 216 370 196 320 Z" fill="url(#lensGlow)"/>
    <path d="M 802 266 L 758 216 Q 714 198 554 210 L 542 326 Q 558 376 682 376 Q 784 370 804 320 Z" fill="url(#lensGlow)"/>
    <path d="M 238 232 C 300 208 370 204 438 216" fill="none" stroke="url(#shine)" stroke-width="20" stroke-linecap="round"/>
    <path d="M 582 220 C 646 208 708 216 768 240" fill="none" stroke="url(#shine)" stroke-width="13" stroke-linecap="round"/>
  </g>
  <g>
    <path d="M 474 238 Q 500 224 526 238 L 526 272 Q 500 284 474 272 Z" fill="url(#blackFrame)"/>
    <path d="M 480 244 Q 500 232 520 244" fill="none" stroke="#7d837f" stroke-width="2.5" stroke-linecap="round" opacity="0.75"/>
  </g>
  <g fill="none" stroke="#8b918d" stroke-width="2" opacity="0.55">
    <path d="M 180 236 L 214 192 Q 262 172 466 190"/>
    <path d="M 820 236 L 786 192 Q 738 172 534 190"/>
  </g>
  <g fill="url(#gold)" opacity="0.8">
    <circle cx="196" cy="272" r="3.5"/>
    <circle cx="804" cy="272" r="3.5"/>
  </g>
  `,
  `<clipPath id="wayfarer-clip">
    <path d="M 198 266 L 242 216 Q 286 198 446 210 L 458 326 Q 442 376 318 376 Q 216 370 196 320 Z"/>
    <path d="M 802 266 L 758 216 Q 714 198 554 210 L 542 326 Q 558 376 682 376 Q 784 370 804 320 Z"/>
  </clipPath>`,
);

const catEyeOuterLeft = "M 142 196 Q 232 148 360 174 L 496 300 Q 482 406 316 406 Q 184 396 154 314 Q 134 250 142 196 Z";
const catEyeOuterRight = "M 858 196 Q 768 148 640 174 L 504 300 Q 518 406 684 406 Q 816 396 846 314 Q 866 250 858 196 Z";
const catEyeLensLeft = "M 190 226 Q 258 190 350 204 L 458 306 Q 446 370 320 372 Q 216 364 196 304 Q 180 260 190 226 Z";
const catEyeLensRight = "M 810 226 Q 742 190 650 204 L 542 306 Q 554 370 680 372 Q 784 364 804 304 Q 820 260 810 226 Z";

const catEye = svg(
  `
  <g fill="none" stroke="url(#blackFrame)" stroke-linecap="round">
    <path d="M 188 268 C 140 258 110 238 80 210" stroke-width="10"/>
    <path d="M 812 268 C 860 258 890 238 920 210" stroke-width="10"/>
  </g>
  <g>
    <path d="${catEyeOuterLeft}" fill="url(#tortoise)"/>
    <path d="${catEyeOuterRight}" fill="url(#tortoise)"/>
  </g>
  <g clip-path="url(#cat-eye-frame-clip)">
    <g fill="#1a0e07" opacity="0.62">
      <ellipse cx="196" cy="236" rx="18" ry="11" transform="rotate(-24 196 236)"/>
      <ellipse cx="260" cy="208" rx="12" ry="8" transform="rotate(-14 260 208)"/>
      <ellipse cx="342" cy="224" rx="15" ry="9" transform="rotate(8 342 224)"/>
      <ellipse cx="430" cy="282" rx="10" ry="7" transform="rotate(34 430 282)"/>
      <ellipse cx="804" cy="236" rx="18" ry="11" transform="rotate(24 804 236)"/>
      <ellipse cx="740" cy="208" rx="12" ry="8" transform="rotate(14 740 208)"/>
      <ellipse cx="658" cy="224" rx="15" ry="9" transform="rotate(-8 658 224)"/>
      <ellipse cx="570" cy="282" rx="10" ry="7" transform="rotate(-34 570 282)"/>
    </g>
    <g fill="#c69a64" opacity="0.32">
      <ellipse cx="226" cy="266" rx="16" ry="7" transform="rotate(-18 226 266)"/>
      <ellipse cx="774" cy="266" rx="16" ry="7" transform="rotate(18 774 266)"/>
      <ellipse cx="312" cy="188" rx="11" ry="6" transform="rotate(6 312 188)"/>
      <ellipse cx="688" cy="188" rx="11" ry="6" transform="rotate(-6 688 188)"/>
    </g>
  </g>
  <g>
    <path d="${catEyeLensLeft}" fill="url(#lensBrown)"/>
    <path d="${catEyeLensRight}" fill="url(#lensBrown)"/>
  </g>
  <g clip-path="url(#cat-eye-lens-clip)">
    <path d="${catEyeLensLeft}" fill="url(#lensGlow)"/>
    <path d="${catEyeLensRight}" fill="url(#lensGlow)"/>
    <path d="M 222 252 C 280 222 352 216 428 238" fill="none" stroke="url(#shine)" stroke-width="16" stroke-linecap="round"/>
    <path d="M 572 242 C 638 220 706 226 772 252" fill="none" stroke="url(#shine)" stroke-width="11" stroke-linecap="round"/>
  </g>
  <g fill="none" stroke="url(#gold)" stroke-linecap="round">
    <path d="M 468 246 Q 500 230 532 246" stroke-width="5"/>
    <path d="M 196 216 Q 260 176 356 194" stroke-width="4" opacity="0.75"/>
    <path d="M 804 216 Q 740 176 644 194" stroke-width="4" opacity="0.75"/>
  </g>
  <g fill="url(#gold)">
    <circle cx="190" cy="270" r="5"/>
    <circle cx="810" cy="270" r="5"/>
  </g>
  `,
  `<clipPath id="cat-eye-frame-clip">
    <path d="${catEyeOuterLeft}"/><path d="${catEyeOuterRight}"/>
  </clipPath>
  <clipPath id="cat-eye-lens-clip">
    <path d="${catEyeLensLeft}"/><path d="${catEyeLensRight}"/>
  </clipPath>`,
);

const round = svg(
  `
  <g fill="none" stroke="url(#silver)" stroke-linecap="round">
    <path d="M 186 300 C 140 288 108 264 76 234" stroke-width="7"/>
    <path d="M 814 300 C 860 288 892 264 924 234" stroke-width="7"/>
  </g>
  <g>
    <circle cx="336" cy="306" r="154" fill="url(#lensSmoke)"/>
    <circle cx="664" cy="306" r="154" fill="url(#lensSmoke)"/>
  </g>
  <g clip-path="url(#round-lens-clip)">
    <circle cx="336" cy="306" r="154" fill="url(#lensGlow)"/>
    <circle cx="664" cy="306" r="154" fill="url(#lensGlow)"/>
    <path d="M 224 236 C 292 202 390 204 456 238" fill="none" stroke="url(#shine)" stroke-width="22" stroke-linecap="round"/>
    <path d="M 552 240 C 622 208 716 214 778 248" fill="none" stroke="url(#shine)" stroke-width="13" stroke-linecap="round"/>
  </g>
  <g fill="none" stroke="url(#silver)">
    <circle cx="336" cy="306" r="154" stroke-width="9"/>
    <circle cx="664" cy="306" r="154" stroke-width="9"/>
    <circle cx="336" cy="306" r="166" stroke-width="2.5" opacity="0.65"/>
    <circle cx="664" cy="306" r="166" stroke-width="2.5" opacity="0.65"/>
  </g>
  <g fill="none" stroke="url(#silver)" stroke-linecap="round">
    <path d="M 490 282 Q 500 268 510 282" stroke-width="6"/>
    <path d="M 490 330 Q 500 344 510 330" stroke-width="4" opacity="0.7"/>
  </g>
  <g fill="url(#gold)">
    <circle cx="196" cy="288" r="4.5"/>
    <circle cx="804" cy="288" r="4.5"/>
  </g>
  `,
  `<clipPath id="round-lens-clip">
    <circle cx="336" cy="306" r="154"/>
    <circle cx="664" cy="306" r="154"/>
  </clipPath>`,
);

const square = svg(
  `
  <g fill="none" stroke="url(#goldSoft)" stroke-linecap="round">
    <path d="M 194 280 C 146 270 112 246 80 216" stroke-width="11"/>
    <path d="M 806 280 C 854 270 888 246 920 216" stroke-width="11"/>
  </g>
  <g>
    <path d="M 150 232 Q 150 184 200 180 L 470 190 Q 492 195 492 222 L 486 350 Q 482 390 440 396 L 210 390 Q 164 385 160 345 Z" fill="url(#goldSoft)"/>
    <path d="M 850 232 Q 850 184 800 180 L 530 190 Q 508 195 508 222 L 514 350 Q 518 390 560 396 L 790 390 Q 836 385 840 345 Z" fill="url(#goldSoft)"/>
  </g>
  <g>
    <path d="M 192 248 Q 192 216 222 214 L 442 222 Q 460 224 460 242 L 456 334 Q 454 362 426 366 L 228 360 Q 200 357 198 330 Z" fill="url(#lensBrown)"/>
    <path d="M 808 248 Q 808 216 778 214 L 558 222 Q 540 224 540 242 L 544 334 Q 546 362 574 366 L 772 360 Q 800 357 802 330 Z" fill="url(#lensBrown)"/>
  </g>
  <g clip-path="url(#square-lens-clip)">
    <path d="M 192 248 Q 192 216 222 214 L 442 222 Q 460 224 460 242 L 456 334 Q 454 362 426 366 L 228 360 Q 200 357 198 330 Z" fill="url(#lensGlow)"/>
    <path d="M 808 248 Q 808 216 778 214 L 558 222 Q 540 224 540 242 L 544 334 Q 546 362 574 366 L 772 360 Q 800 357 802 330 Z" fill="url(#lensGlow)"/>
    <path d="M 224 240 L 432 248" fill="none" stroke="url(#shine)" stroke-width="20" stroke-linecap="round"/>
    <path d="M 568 248 L 776 240" fill="none" stroke="url(#shine)" stroke-width="12" stroke-linecap="round"/>
  </g>
  <g>
    <path d="M 486 224 Q 500 212 514 224 L 514 266 Q 500 280 486 266 Z" fill="url(#goldSoft)"/>
    <path d="M 492 232 Q 500 224 508 232" fill="none" stroke="#7a5724" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g fill="none" stroke="#f7e8bd" stroke-width="2.5" opacity="0.55">
    <path d="M 166 220 Q 190 192 224 194 L 452 202"/>
    <path d="M 834 220 Q 810 192 776 194 L 548 202"/>
  </g>
  <g fill="#3c2a10">
    <circle cx="200" cy="278" r="5"/>
    <circle cx="800" cy="278" r="5"/>
  </g>
  <g fill="none" stroke="#0a0806" stroke-width="3" opacity="0.45">
    <path d="M 192 248 Q 192 216 222 214 L 442 222 Q 460 224 460 242 L 456 334 Q 454 362 426 366 L 228 360 Q 200 357 198 330 Z"/>
    <path d="M 808 248 Q 808 216 778 214 L 558 222 Q 540 224 540 242 L 544 334 Q 546 362 574 366 L 772 360 Q 800 357 802 330 Z"/>
  </g>
  `,
  `<clipPath id="square-lens-clip">
    <path d="M 192 248 Q 192 216 222 214 L 442 222 Q 460 224 460 242 L 456 334 Q 454 362 426 366 L 228 360 Q 200 357 198 330 Z"/>
    <path d="M 808 248 Q 808 216 778 214 L 558 222 Q 540 224 540 242 L 544 334 Q 546 362 574 366 L 772 360 Q 800 357 802 330 Z"/>
  </clipPath>`,
);

const shieldLens = "M 108 244 Q 500 172 892 244 L 860 332 Q 640 400 522 370 Q 500 360 478 370 Q 360 400 140 332 Z";

const shield = svg(
  `
  <g fill="none" stroke="url(#blackFrame)" stroke-linecap="round">
    <path d="M 196 282 C 142 270 108 244 76 210" stroke-width="20"/>
    <path d="M 804 282 C 858 270 892 244 924 210" stroke-width="20"/>
  </g>
  <path d="${shieldLens}" fill="url(#lensSmoke)"/>
  <g clip-path="url(#shield-clip)">
    <path d="${shieldLens}" fill="url(#lensGlow)"/>
    <path d="M 160 254 Q 500 198 840 254" fill="none" stroke="url(#shine)" stroke-width="26" stroke-linecap="round"/>
    <path d="M 188 300 Q 500 254 812 300" fill="none" stroke="url(#shine)" stroke-width="10" stroke-linecap="round" opacity="0.55"/>
    <path d="${shieldLens}" fill="none" stroke="#050606" stroke-width="6" opacity="0.38"/>
  </g>
  <g fill="none" stroke="url(#blackFrame)" stroke-linecap="round">
    <path d="M 108 244 Q 500 172 892 244" stroke-width="14"/>
    <path d="M 140 332 Q 360 400 478 370 Q 500 360 522 370 Q 640 400 860 332" stroke-width="8"/>
    <path d="M 118 286 L 144 300" stroke-width="12"/>
    <path d="M 882 286 L 856 300" stroke-width="12"/>
  </g>
  <g fill="none" stroke="url(#gold)" stroke-linecap="round">
    <path d="M 118 246 Q 500 178 882 246" stroke-width="3" opacity="0.8"/>
    <path d="M 196 282 Q 500 224 804 282" stroke-width="2" opacity="0.4"/>
    <path d="M 478 370 Q 500 360 522 370" stroke-width="3" opacity="0.75"/>
  </g>
  <g fill="url(#gold)">
    <circle cx="194" cy="282" r="5"/>
    <circle cx="806" cy="282" r="5"/>
  </g>
  `,
  `<clipPath id="shield-clip">
    <path d="${shieldLens}"/>
  </clipPath>`,
);

const assets = [
  ["aviator-gold", aviator],
  ["wayfarer-noir", wayfarer],
  ["cat-eye-rose", catEye],
  ["round-blue", round],
  ["tortoise-amber", square],
  ["black-iso", shield],
];

await Promise.all([mkdir(sourceDir, { recursive: true }), mkdir(publicDir, { recursive: true })]);

for (const [name, markup] of assets) {
  const source = markup.replace(/[ \t]+$/gm, "");
  await writeFile(resolve(sourceDir, `${name}.svg`), source, "utf8");
  await sharp(Buffer.from(source), { density: 144 })
    .resize({ width: 1200 })
    .webp({ quality: 92, alphaQuality: 100, effort: 5 })
    .toFile(resolve(publicDir, `${name}.webp`));
  console.log(`generated public/images/hero/${name}.webp`);
}