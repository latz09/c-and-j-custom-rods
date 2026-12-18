// Phase 8D-alt: rod photos with white or light backgrounds show as boxes on the light card / gallery
// gradient. mix-blend-mode: multiply lets the white blend into the gradient. Transparent PNGs are
// unaffected. Never use it on the dark glow background (it would black the photo out).

// Checked Dec 18: the 3 White-blank rods look the same blended as on their white photo backgrounds
// (the shaft is faint either way), so they blend too. Flip to true to show them unblended.
export const SKIP_BLEND_FOR_WHITE_BLANKS = false;

export const BLEND_CLASS = 'mix-blend-multiply';

// Blank color comes from the custom.blank metafield (product page query only). List queries don't
// fetch metafields, so fall back to the title, where the blank color follows the length:
// `2'8" White Carbon Crush, ...`.
export function isWhiteBlank(product) {
	const blank = product?.metafields?.blank;
	if (blank) return /^white$/i.test(blank.trim());
	return /^\S+\s+white\b/i.test(product?.title ?? '');
}

export function shouldBlendRodImages(product) {
	return !(SKIP_BLEND_FOR_WHITE_BLANKS && isWhiteBlank(product));
}
