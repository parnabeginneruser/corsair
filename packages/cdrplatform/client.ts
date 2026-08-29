import type { ApiRequestOptions, OpenAPIConfig } from 'corsair/http';
import { ApiError, request } from 'corsair/http';

export class CdrPlatformAPIError extends Error {
	constructor(
		message: string,
		public readonly code?: string,
		public readonly status?: number,
		public readonly body?: unknown,
	) {
		super(message);
		this.name = 'CdrPlatformAPIError';
	}
}

export const CDRPLATFORM_API_BASE = 'https://api.cdrplatform.com';

export async function makeCdrPlatformRequest<T>(
	endpoint: string,
	apiKey: string,
	options: {
		method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
		body?: unknown;
		query?: Record<string, string | number | boolean | undefined>;
	} = {},
): Promise<T> {
	const { method = 'GET', body, query } = options;

	const authHeader =
		apiKey.startsWith('Api-Key ') || apiKey.startsWith('Bearer ')
			? apiKey
			: `Api-Key ${apiKey}`;

	const config: OpenAPIConfig = {
		BASE: CDRPLATFORM_API_BASE,
		VERSION: '1.0.0',
		WITH_CREDENTIALS: false,
		CREDENTIALS: 'omit',
		TOKEN: apiKey,
		HEADERS: {
			'Content-Type': 'application/json',
			Authorization: authHeader,
		},
	};

	const normalizedUrl = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

	const requestOptions: ApiRequestOptions = {
		method,
		url: normalizedUrl,
		body:
			method === 'POST' || method === 'PUT' || method === 'PATCH'
				? body
				: undefined,
		mediaType: 'application/json; charset=utf-8',
		query: method === 'GET' ? query : undefined,
	};

	try {
		return await request<T>(config, requestOptions);
	} catch (error: unknown) {
		if (error instanceof ApiError) {
			const msg =
				typeof error.body === 'object' && error.body && 'message' in error.body
					? String((error.body as Record<string, unknown>).message)
					: error.message;
			throw new CdrPlatformAPIError(
				msg || error.message,
				(error.body as Record<string, unknown>)?.code as string | undefined,
				error.status,
				error.body,
			);
		}
		if (error instanceof Error) {
			throw new CdrPlatformAPIError(error.message);
		}
		throw new CdrPlatformAPIError('Unknown error');
	}
}
