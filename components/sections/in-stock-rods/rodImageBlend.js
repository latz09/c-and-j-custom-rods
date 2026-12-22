// Phase 8D-alt: rod photos with white or light backgrounds show as boxes on the light card / gallery
// gradient. mix-blend-mode: multiply lets the white blend into the gradient. Transparent PNGs are
// unaffected. Never use it on the dark glow background (it would black the photo out).

// Every rod photo blends, White-blank rods included (checked Dec 18: they look the same either
// way). The SKIP_BLEND_FOR_WHITE_BLANKS flag that could turn it off for them was removed in L3B.
export const BLEND_CLASS = 'mix-blend-multiply';
