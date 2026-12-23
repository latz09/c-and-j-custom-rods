'use server';

import {
	cartLinesUpdate,
	cartLinesRemove,
	getCart,
} from '@/utils/shopify/cart/cartQueries';
import {
	ok,
	fail,
	firstError,
	readCartId,
	clearCartId,
	addLinesToCart,
} from '@/lib/cart/cartServer';

// Every action returns { cart, error }.
// A Shopify rejection (userErrors) shows Shopify's own message. A throw (timeout, Shopify
// unreachable) leaves the result unknown, so the add message asks the customer to check first.
const ADD_UNKNOWN_MESSAGE = 'Could not add to cart. Please open your cart to check before trying again.';
const UPDATE_FAILED_MESSAGE = 'Could not update your cart. Please try again.';

// Current cart, or { cart: null } if none / expired.
export async function getCartAction() {
	try {
		const cartId = await readCartId();
		if (!cartId) return ok(null);

		const cart = await getCart(cartId);
		if (!cart) {
			await clearCartId();
			return ok(null);
		}
		return ok(cart);
	} catch (err) {
		console.error('getCartAction failed:', err);
		return fail('Could not load your cart.');
	}
}

/**
 * lines: [{ variantId, quantity?, attributes?: [{ key, value }] }]
 * Takes an array so several lines can be added in one call.
 */
export async function addToCartAction(lines) {
	try {
		const input = (lines || []).map((l) => ({
			merchandiseId: l.variantId,
			quantity: l.quantity || 1,
			...(l.attributes?.length && { attributes: l.attributes }),
		}));
		if (!input.length || input.some((l) => !l.merchandiseId)) {
			return fail('Missing product variant.');
		}

		return await addLinesToCart(input);
	} catch (err) {
		// A throw here (timeout, Shopify unreachable) means the add may still have gone through.
		console.error('addToCartAction failed:', err);
		return fail(ADD_UNKNOWN_MESSAGE);
	}
}

// quantity 0 removes the line.
export async function updateCartLineAction(lineId, quantity) {
	try {
		const cartId = await readCartId();
		if (!cartId) return fail('No cart.');

		const res =
			quantity > 0
				? await cartLinesUpdate(cartId, [{ id: lineId, quantity }])
				: await cartLinesRemove(cartId, [lineId]);

		if (!res.cart) return fail(firstError(res.userErrors) || UPDATE_FAILED_MESSAGE);
		return ok(res.cart);
	} catch (err) {
		console.error('updateCartLineAction failed:', err);
		return fail(UPDATE_FAILED_MESSAGE);
	}
}

// Sets several lines to the same quantity in one call (a custom build's base and options lines
// move together). quantity 0 removes them.
export async function updateCartLinesAction(lineIds, quantity) {
	try {
		const cartId = await readCartId();
		if (!cartId) return fail('No cart.');
		if (!Array.isArray(lineIds) || !lineIds.length) return fail('Missing cart line.');

		const res =
			quantity > 0
				? await cartLinesUpdate(
						cartId,
						lineIds.map((id) => ({ id, quantity })),
					)
				: await cartLinesRemove(cartId, lineIds);

		if (!res.cart) return fail(firstError(res.userErrors) || UPDATE_FAILED_MESSAGE);
		return ok(res.cart);
	} catch (err) {
		console.error('updateCartLinesAction failed:', err);
		return fail(UPDATE_FAILED_MESSAGE);
	}
}

export async function removeCartLinesAction(lineIds) {
	try {
		const cartId = await readCartId();
		if (!cartId) return fail('No cart.');

		const res = await cartLinesRemove(cartId, lineIds);
		if (!res.cart) return fail(firstError(res.userErrors) || UPDATE_FAILED_MESSAGE);
		return ok(res.cart);
	} catch (err) {
		console.error('removeCartLinesAction failed:', err);
		return fail(UPDATE_FAILED_MESSAGE);
	}
}
