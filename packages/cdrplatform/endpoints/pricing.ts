import { logEventFromContext } from 'corsair/core';
import { makeCdrPlatformRequest } from '../client';
import type { CdrPlatformEndpoints } from '../index';
import type { PricingGetInfoResponse } from './types';

/**
 * Retrieve current pricing, fees, and billing thresholds for carbon removal.
 *
 * Operation: CDR_PLATFORM_GET_PRICING_AND_BILLING_INFO
 * API: GET /v1/pricing/
 */
export const getInfo: CdrPlatformEndpoints['pricingGetInfo'] = async (
	ctx,
	input,
) => {
	const query: Record<string, string | undefined> = {};
	if (input?.currency) {
		query.currency = input.currency;
	}

	const response = await makeCdrPlatformRequest<PricingGetInfoResponse>(
		'v1/pricing/',
		ctx.key,
		{
			method: 'GET',
			query,
		},
	);

	await logEventFromContext(
		ctx,
		'cdrplatform.pricing.getInfo',
		{ currency: input?.currency ?? 'usd' },
		'completed',
	);

	return response;
};
