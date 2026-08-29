import { AuthMissingError, logEventFromContext } from 'corsair/core';
import * as clientModule from './client';
import {
	CdrGetPriceInputSchema,
	CdrGetPriceResponseSchema,
	CdrPurchaseInputSchema,
	CdrPurchaseResponseSchema,
	HealthCheckInputSchema,
	HealthCheckResponseSchema,
	PricingGetInfoInputSchema,
	PricingGetInfoResponseSchema,
} from './endpoints/types';
import { Cdr, Health, Pricing } from './endpoints';
import { cdrplatform } from './index';

jest.mock('corsair/core', () => {
	const original = jest.requireActual('corsair/core');
	return {
		...original,
		logEventFromContext: jest.fn().mockResolvedValue(undefined),
	};
});

jest.mock('./client', () => {
	const actual = jest.requireActual('./client');
	return {
		...actual,
		makeCdrPlatformRequest: jest.fn(),
	};
});

const mockMakeCdrPlatformRequest =
	clientModule.makeCdrPlatformRequest as jest.MockedFunction<
		typeof clientModule.makeCdrPlatformRequest
	>;
const mockLog = jest.mocked(logEventFromContext);

function createCtx() {
	return { key: 'test-api-key' } as never;
}

describe('CdrPlatform schemas', () => {
	it('parses Get CDR Price input and response', () => {
		const input = CdrGetPriceInputSchema.safeParse({
			items: [
				{ method_type: 'bio-oil', cdr_amount: 100 },
				{ method_type: 'kelp-sinking', cdr_amount: 50 },
			],
			weight_unit: 'kg',
			currency: 'usd',
		});
		expect(input.success).toBe(true);

		const response = CdrGetPriceResponseSchema.safeParse({
			total_price: 16200,
			currency: 'usd',
			weight_unit: 'kg',
			removal_cost: 15000,
			service_fee: 1200,
			flat_fee: 0,
			items: [
				{
					method_type: 'bio-oil',
					cdr_amount: 100,
					unit_price: 100,
					removal_cost: 10000,
				},
				{
					method_type: 'kelp-sinking',
					cdr_amount: 50,
					unit_price: 100,
					removal_cost: 5000,
				},
			],
		});
		expect(response.success).toBe(true);
	});

	it('parses Health Check input and response', () => {
		const input = HealthCheckInputSchema.safeParse({});
		expect(input.success).toBe(true);

		const response = HealthCheckResponseSchema.safeParse({
			status: 'ok',
			api: 'healthy',
			database: 'connected',
			timestamp: '2026-08-29T12:00:00Z',
		});
		expect(response.success).toBe(true);
	});

	it('parses Pricing and Billing Info input and response', () => {
		const input = PricingGetInfoInputSchema.safeParse({
			currency: 'usd',
		});
		expect(input.success).toBe(true);

		const response = PricingGetInfoResponseSchema.safeParse({
			methods: [
				{
					method_type: 'bio-oil',
					name: 'Bio-oil Underground Injection',
					price_per_kg: 100,
					price_per_ton: 100000,
					currency: 'usd',
					available: true,
				},
				{
					method_type: 'kelp-sinking',
					name: 'Kelp Sinking (Macroalgae)',
					price_per_kg: 120,
					price_per_ton: 120000,
					currency: 'usd',
					available: true,
				},
			],
			fees: {
				variable_fee_percent: 8,
				flat_fee_cents: 1000,
				currency: 'usd',
			},
			billing_thresholds: {
				minimum_amount_kg: 1,
				minimum_charge_cents: 1000,
			},
			supported_currencies: ['usd', 'eur', 'gbp', 'chf'],
			supported_methods: ['bio-oil', 'kelp-sinking', 'forestation'],
		});
		expect(response.success).toBe(true);
	});

	it('parses Post CDR Purchase input and response', () => {
		const input = CdrPurchaseInputSchema.safeParse({
			items: [{ method_type: 'bio-oil', cdr_amount: 500 }],
			weight_unit: 'kg',
			currency: 'usd',
			beneficiary_name: 'Acme Corp',
			certificate_issued_to: 'Acme Corp Carbon Offset 2026',
			order_reference: 'ORDER-2026-001',
		});
		expect(input.success).toBe(true);

		const response = CdrPurchaseResponseSchema.safeParse({
			id: 'cdr_ord_123456789',
			status: 'completed',
			total_price: 54000,
			currency: 'usd',
			weight_unit: 'kg',
			removal_cost: 50000,
			service_fee: 4000,
			items: [{ method_type: 'bio-oil', cdr_amount: 500, cost: 50000 }],
			certificate_url: 'https://api.cdrplatform.com/certificates/cdr_ord_123456789.pdf',
			created_at: '2026-08-29T12:00:00Z',
			order_reference: 'ORDER-2026-001',
			beneficiary_name: 'Acme Corp',
		});
		expect(response.success).toBe(true);
	});

	it('rejects invalid CDR Purchase input without items', () => {
		const invalid = CdrPurchaseInputSchema.safeParse({
			items: [],
		});
		expect(invalid.success).toBe(false);
	});
});

describe('CdrPlatform endpoints', () => {
	const plugin = cdrplatform({ key: 'test-api-key' });
	const endpoints = plugin.endpoints!;

	beforeEach(() => {
		jest.clearAllMocks();
	});

	it('cdr.getPrice calls /v1/cdr/price/ with POST', async () => {
		const mockResponse = {
			total_price: 16200,
			currency: 'usd',
			weight_unit: 'kg',
			removal_cost: 15000,
			service_fee: 1200,
			items: [
				{ method_type: 'bio-oil', cdr_amount: 100, unit_price: 100, removal_cost: 10000 },
				{ method_type: 'kelp-sinking', cdr_amount: 50, unit_price: 100, removal_cost: 5000 },
			],
		};
		mockMakeCdrPlatformRequest.mockResolvedValueOnce(mockResponse);

		const result = await endpoints.cdr.getPrice(createCtx(), {
			items: [
				{ method_type: 'bio-oil', cdr_amount: 100 },
				{ method_type: 'kelp-sinking', cdr_amount: 50 },
			],
			weight_unit: 'kg',
			currency: 'usd',
		});

		expect(result).toEqual(mockResponse);
		expect(mockMakeCdrPlatformRequest).toHaveBeenCalledWith(
			'v1/cdr/price/',
			'test-api-key',
			{
				method: 'POST',
				body: {
					items: [
						{ method_type: 'bio-oil', cdr_amount: 100 },
						{ method_type: 'kelp-sinking', cdr_amount: 50 },
					],
					weight_unit: 'kg',
					currency: 'usd',
				},
			},
		);
		expect(mockLog).toHaveBeenCalledWith(
			expect.anything(),
			'cdrplatform.cdr.getPrice',
			expect.objectContaining({ itemCount: 2, currency: 'usd', weightUnit: 'kg' }),
			'completed',
		);
	});

	it('cdr.purchase calls /v1/cdr/ with POST', async () => {
		const mockResponse = {
			id: 'cdr_ord_987654',
			status: 'completed',
			total_price: 54000,
			currency: 'usd',
			weight_unit: 'kg',
		};
		mockMakeCdrPlatformRequest.mockResolvedValueOnce(mockResponse);

		const result = await endpoints.cdr.purchase(createCtx(), {
			items: [{ method_type: 'bio-oil', cdr_amount: 500 }],
			currency: 'usd',
			weight_unit: 'kg',
			beneficiary_name: 'Acme Corp',
		});

		expect(result).toEqual(mockResponse);
		expect(mockMakeCdrPlatformRequest).toHaveBeenCalledWith(
			'v1/cdr/',
			'test-api-key',
			{
				method: 'POST',
				body: {
					items: [{ method_type: 'bio-oil', cdr_amount: 500 }],
					currency: 'usd',
					weight_unit: 'kg',
					beneficiary_name: 'Acme Corp',
				},
			},
		);
		expect(mockLog).toHaveBeenCalledWith(
			expect.anything(),
			'cdrplatform.cdr.purchase',
			expect.objectContaining({ orderId: 'cdr_ord_987654', status: 'completed' }),
			'completed',
		);
	});

	it('health.check calls /v1/health/ with GET', async () => {
		const mockResponse = {
			status: 'ok',
			api: 'healthy',
			database: 'connected',
		};
		mockMakeCdrPlatformRequest.mockResolvedValueOnce(mockResponse);

		const result = await endpoints.health.check(createCtx(), {});

		expect(result).toEqual(mockResponse);
		expect(mockMakeCdrPlatformRequest).toHaveBeenCalledWith(
			'v1/health/',
			'test-api-key',
			{
				method: 'GET',
			},
		);
		expect(mockLog).toHaveBeenCalledWith(
			expect.anything(),
			'cdrplatform.health.check',
			expect.objectContaining({ status: 'ok' }),
			'completed',
		);
	});

	it('pricing.getInfo calls /v1/pricing/ with GET and query params', async () => {
		const mockResponse = {
			methods: [{ method_type: 'bio-oil', price_per_kg: 100 }],
			fees: { variable_fee_percent: 8 },
		};
		mockMakeCdrPlatformRequest.mockResolvedValueOnce(mockResponse);

		const result = await endpoints.pricing.getInfo(createCtx(), {
			currency: 'usd',
		});

		expect(result).toEqual(mockResponse);
		expect(mockMakeCdrPlatformRequest).toHaveBeenCalledWith(
			'v1/pricing/',
			'test-api-key',
			{
				method: 'GET',
				query: { currency: 'usd' },
			},
		);
		expect(mockLog).toHaveBeenCalledWith(
			expect.anything(),
			'cdrplatform.pricing.getInfo',
			expect.objectContaining({ currency: 'usd' }),
			'completed',
		);
	});
});

describe('CdrPlatform plugin factory & keyBuilder', () => {
	it('instantiates plugin with correct properties and default auth', () => {
		const plugin = cdrplatform({ key: 'test-api-key' });
		expect(plugin.id).toBe('cdrplatform');
		expect(plugin.endpoints!.cdr.getPrice).toBe(Cdr.getPrice);
		expect(plugin.endpoints!.cdr.purchase).toBe(Cdr.purchase);
		expect(plugin.endpoints!.health.check).toBe(Health.check);
		expect(plugin.endpoints!.pricing.getInfo).toBe(Pricing.getInfo);
		expect(plugin.webhooks).toEqual({});
	});

	it('builds endpoint key from direct option', async () => {
		const plugin = cdrplatform({ key: 'direct-api-key' });
		const key = await plugin.keyBuilder!(
			{
				authType: 'api_key',
				keys: {
					get_api_key: jest.fn().mockResolvedValue('stored-api-key'),
				},
			} as never,
			'endpoint',
		);
		expect(key).toBe('direct-api-key');
	});

	it('builds endpoint key from ctx.keys if direct option is missing', async () => {
		const plugin = cdrplatform();
		const key = await plugin.keyBuilder!(
			{
				authType: 'api_key',
				keys: {
					get_api_key: jest.fn().mockResolvedValue('stored-api-key'),
				},
			} as never,
			'endpoint',
		);
		expect(key).toBe('stored-api-key');
	});

	it('throws AuthMissingError when no key is available', async () => {
		const oldEnv1 = process.env.CDR_PLATFORM_API_KEY;
		const oldEnv2 = process.env.CDRPLATFORM_API_KEY;
		delete process.env.CDR_PLATFORM_API_KEY;
		delete process.env.CDRPLATFORM_API_KEY;

		try {
			const plugin = cdrplatform({});
			await expect(
				plugin.keyBuilder!(
					{
						authType: 'api_key',
						keys: {
							get_api_key: jest.fn().mockResolvedValue(undefined),
						},
					} as never,
					'endpoint',
				),
			).rejects.toBeInstanceOf(AuthMissingError);
		} finally {
			if (oldEnv1 !== undefined) process.env.CDR_PLATFORM_API_KEY = oldEnv1;
			if (oldEnv2 !== undefined) process.env.CDRPLATFORM_API_KEY = oldEnv2;
		}
	});
});
