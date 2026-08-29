import { logEventFromContext } from 'corsair/core';
import { makeCdrPlatformRequest } from '../client';
import type { CdrPlatformEndpoints } from '../index';
import type { CdrGetPriceResponse, CdrPurchaseResponse } from './types';

/**
 * Calculate the cost of carbon dioxide removal services.
 * Input supports one or more removal methods (e.g. bio-oil, kelp-sinking) with amounts in kilograms.
 * Returns detailed pricing in USD cents.
 *
 * Operation: CDR_PLATFORM_GET_CDR_PRICE
 * API: POST /v1/cdr/price/
 */
export const getPrice: CdrPlatformEndpoints['cdrGetPrice'] = async (
	ctx,
	input,
) => {
	const response = await makeCdrPlatformRequest<CdrGetPriceResponse>(
		'v1/cdr/price/',
		ctx.key,
		{
			method: 'POST',
			body: input,
		},
	);

	await logEventFromContext(
		ctx,
		'cdrplatform.cdr.getPrice',
		{
			itemCount: input.items.length,
			currency: input.currency ?? 'usd',
			weightUnit: input.weight_unit ?? 'kg',
		},
		'completed',
	);

	return response;
};

/**
 * Initiate a purchase of carbon dioxide removal credits.
 * Accepts the required removal methods, amounts, and purchase details.
 *
 * Operation: CDR_PLATFORM_POST_CDR_PURCHASE
 * API: POST /v1/cdr/
 */
export const purchase: CdrPlatformEndpoints['cdrPurchase'] = async (
	ctx,
	input,
) => {
	const response = await makeCdrPlatformRequest<CdrPurchaseResponse>(
		'v1/cdr/',
		ctx.key,
		{
			method: 'POST',
			body: input,
		},
	);

	await logEventFromContext(
		ctx,
		'cdrplatform.cdr.purchase',
		{
			orderId: response.id,
			status: response.status,
			totalPrice: response.total_price,
			currency: response.currency,
		},
		'completed',
	);

	return response;
};
