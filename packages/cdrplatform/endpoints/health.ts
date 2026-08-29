import { logEventFromContext } from 'corsair/core';
import { makeCdrPlatformRequest } from '../client';
import type { CdrPlatformEndpoints } from '../index';
import type { HealthCheckResponse } from './types';

/**
 * Check CDR Platform service health, including API/database/core service status.
 *
 * Operation: CDR_PLATFORM_GET_HEALTH_CHECK
 * API: GET /v1/health/
 */
export const check: CdrPlatformEndpoints['healthCheck'] = async (
	ctx,
	input,
) => {
	const response = await makeCdrPlatformRequest<HealthCheckResponse>(
		'v1/health/',
		ctx.key,
		{
			method: 'GET',
		},
	);

	await logEventFromContext(
		ctx,
		'cdrplatform.health.check',
		{ status: response.status },
		'completed',
	);

	return response;
};
