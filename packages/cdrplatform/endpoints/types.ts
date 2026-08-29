import { z } from 'zod';

// ─────────────────────────────────────────────────────────────────────────────
// Common Schemas
// ─────────────────────────────────────────────────────────────────────────────

export const CdrRemovalMethodSchema = z.enum([
	'bio-oil',
	'kelp-sinking',
	'forestation',
	'direct-air-capture',
	'enhanced-weathering',
]).or(z.string());

export type CdrRemovalMethod = z.infer<typeof CdrRemovalMethodSchema>;

export const CdrWeightUnitSchema = z.enum(['g', 'kg', 't']).default('kg');
export type CdrWeightUnit = z.infer<typeof CdrWeightUnitSchema>;

export const CdrCurrencySchema = z
	.enum(['usd', 'eur', 'gbp', 'chf'])
	.default('usd');
export type CdrCurrency = z.infer<typeof CdrCurrencySchema>;

export const CdrOrderItemInputSchema = z.object({
	method_type: z
		.string()
		.min(1)
		.describe('The CDR removal method, e.g. "bio-oil" or "kelp-sinking"'),
	cdr_amount: z
		.number()
		.positive()
		.describe('The amount of carbon dioxide to remove (in the specified weight unit, e.g. kg)'),
});

export type CdrOrderItemInput = z.infer<typeof CdrOrderItemInputSchema>;

export const CdrPricedItemSchema = z
	.object({
		method_type: z.string(),
		cdr_amount: z.number(),
		unit_price: z
			.number()
			.optional()
			.describe('Cost per unit of removal in cents'),
		removal_cost: z
			.number()
			.optional()
			.describe('Subtotal removal cost for this method in cents'),
	})
	.passthrough();

export type CdrPricedItem = z.infer<typeof CdrPricedItemSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 1. Get CDR Price (Operation: CDR_PLATFORM_GET_CDR_PRICE)
// ─────────────────────────────────────────────────────────────────────────────

export const CdrGetPriceInputSchema = z.object({
	items: z
		.array(CdrOrderItemInputSchema)
		.min(1)
		.describe('List of removal methods and amounts to calculate price for'),
	weight_unit: CdrWeightUnitSchema.optional().describe(
		'Unit of weight for the amounts (defaults to "kg")',
	),
	currency: CdrCurrencySchema.optional().describe(
		'Currency for pricing (defaults to "usd")',
	),
});

export type CdrGetPriceInput = z.infer<typeof CdrGetPriceInputSchema>;

export const CdrGetPriceResponseSchema = z
	.object({
		total_price: z
			.number()
			.describe('Total price including removal costs and fees in cents'),
		currency: z.string().describe('Currency code (e.g. "usd")'),
		weight_unit: z.string().describe('Weight unit (e.g. "kg")'),
		removal_cost: z
			.number()
			.optional()
			.describe('Cost of carbon removal services in cents'),
		service_fee: z
			.number()
			.optional()
			.describe('Variable platform fee in cents (e.g. 8%)'),
		flat_fee: z
			.number()
			.optional()
			.describe('Flat transaction/invoice fee in cents'),
		items: z
			.array(CdrPricedItemSchema)
			.optional()
			.describe('Detailed pricing breakdown per removal method'),
	})
	.passthrough();

export type CdrGetPriceResponse = z.infer<typeof CdrGetPriceResponseSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 2. Get Health Check (Operation: CDR_PLATFORM_GET_HEALTH_CHECK)
// ─────────────────────────────────────────────────────────────────────────────

export const HealthCheckInputSchema = z
	.object({})
	.optional();

export type HealthCheckInput = z.infer<typeof HealthCheckInputSchema>;

export const HealthCheckResponseSchema = z
	.object({
		status: z.string().describe('Health status of the CDR Platform service (e.g. "ok")'),
		api: z.string().optional().describe('API service status'),
		database: z.string().optional().describe('Database connectivity status'),
		timestamp: z.string().optional().describe('ISO timestamp of the health check'),
		version: z.string().optional().describe('Service version'),
		services: z
			.record(z.string(), z.unknown())
			.optional()
			.describe('Status breakdown of internal subsystem components'),
	})
	.passthrough();

export type HealthCheckResponse = z.infer<typeof HealthCheckResponseSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 3. Get Pricing and Billing Info (Operation: CDR_PLATFORM_GET_PRICING_AND_BILLING_INFO)
// ─────────────────────────────────────────────────────────────────────────────

export const PricingGetInfoInputSchema = z
	.object({
		currency: z
			.string()
			.optional()
			.describe('Currency to retrieve pricing and billing details for (e.g. "usd")'),
	})
	.optional();

export type PricingGetInfoInput = z.infer<typeof PricingGetInfoInputSchema>;

export const MethodPricingInfoSchema = z
	.object({
		method_type: z.string().describe('Removal method identifier'),
		name: z.string().optional().describe('Human-readable display name'),
		price_per_kg: z
			.number()
			.optional()
			.describe('Price per kilogram in cents'),
		price_per_ton: z
			.number()
			.optional()
			.describe('Price per metric ton in cents'),
		currency: z.string().optional().describe('Pricing currency code'),
		available: z.boolean().optional().describe('Whether this method is currently available for order'),
	})
	.passthrough();

export type MethodPricingInfo = z.infer<typeof MethodPricingInfoSchema>;

export const FeeStructureSchema = z
	.object({
		variable_fee_percent: z
			.number()
			.optional()
			.describe('Percentage platform service fee (e.g. 8)'),
		flat_fee_cents: z
			.number()
			.optional()
			.describe('Flat fee per order/invoice in cents'),
		flat_fee: z.number().optional().describe('Flat fee amount'),
		currency: z.string().optional().describe('Fee currency code'),
	})
	.passthrough();

export type FeeStructure = z.infer<typeof FeeStructureSchema>;

export const BillingThresholdsSchema = z
	.object({
		minimum_amount_kg: z
			.number()
			.optional()
			.describe('Minimum removal amount in kg'),
		minimum_charge_cents: z
			.number()
			.optional()
			.describe('Minimum transaction charge in cents'),
		minimum_charge: z.number().optional(),
	})
	.passthrough();

export type BillingThresholds = z.infer<typeof BillingThresholdsSchema>;

export const PricingGetInfoResponseSchema = z
	.object({
		methods: z
			.array(MethodPricingInfoSchema)
			.optional()
			.describe('Available carbon removal methods and current unit prices'),
		fees: FeeStructureSchema.optional().describe('Platform fee schedule'),
		billing_thresholds: BillingThresholdsSchema.optional().describe(
			'Billing and order volume thresholds',
		),
		supported_currencies: z
			.array(z.string())
			.optional()
			.describe('Currencies accepted for payment'),
		supported_methods: z
			.array(z.string())
			.optional()
			.describe('Supported CDR removal method types'),
	})
	.passthrough();

export type PricingGetInfoResponse = z.infer<typeof PricingGetInfoResponseSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 4. Post CDR Purchase (Operation: CDR_PLATFORM_POST_CDR_PURCHASE)
// ─────────────────────────────────────────────────────────────────────────────

export const CdrPurchaseInputSchema = z.object({
	items: z
		.array(CdrOrderItemInputSchema)
		.min(1)
		.describe('List of removal methods and amounts to purchase'),
	weight_unit: CdrWeightUnitSchema.optional().describe(
		'Unit of weight for the amounts (defaults to "kg")',
	),
	currency: CdrCurrencySchema.optional().describe(
		'Currency for the purchase (defaults to "usd")',
	),
	beneficiary_name: z
		.string()
		.optional()
		.describe('Name of the beneficiary entity receiving retirement credits'),
	certificate_issued_to: z
		.string()
		.optional()
		.describe('Entity name to appear on the official CDR certificate'),
	order_reference: z
		.string()
		.optional()
		.describe('Customer-provided reference / idempotency key for the order'),
	metadata: z
		.record(z.string(), z.unknown())
		.optional()
		.describe('Custom metadata key-value pairs associated with the purchase'),
});

export type CdrPurchaseInput = z.infer<typeof CdrPurchaseInputSchema>;

export const CdrPurchaseResponseSchema = z
	.object({
		id: z.string().describe('Unique order or transaction identifier'),
		status: z
			.string()
			.describe('Current status of the CDR purchase (e.g. "completed", "pending", "ordered")'),
		total_price: z
			.number()
			.describe('Total amount charged in cents'),
		currency: z.string().describe('Currency code (e.g. "usd")'),
		weight_unit: z.string().optional().describe('Weight unit (e.g. "kg")'),
		removal_cost: z.number().optional().describe('Base removal cost in cents'),
		service_fee: z.number().optional().describe('Service fee charged in cents'),
		flat_fee: z.number().optional().describe('Flat fee charged in cents'),
		items: z
			.array(
				z
					.object({
						method_type: z.string(),
						cdr_amount: z.number(),
						cost: z.number().optional(),
					})
					.passthrough(),
			)
			.optional()
			.describe('Items included in the purchase'),
		certificate_url: z
			.string()
			.optional()
			.describe('URL to the carbon removal retirement certificate PDF'),
		created_at: z.string().optional().describe('ISO timestamp of order creation'),
		order_reference: z.string().optional().describe('Customer order reference'),
		beneficiary_name: z.string().optional().describe('Beneficiary name on record'),
	})
	.passthrough();

export type CdrPurchaseResponse = z.infer<typeof CdrPurchaseResponseSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Map of inputs and outputs
// ─────────────────────────────────────────────────────────────────────────────

export type CdrPlatformEndpointInputs = {
	cdrGetPrice: CdrGetPriceInput;
	healthCheck: HealthCheckInput;
	pricingGetInfo: PricingGetInfoInput;
	cdrPurchase: CdrPurchaseInput;
};

export type CdrPlatformEndpointOutputs = {
	cdrGetPrice: CdrGetPriceResponse;
	healthCheck: HealthCheckResponse;
	pricingGetInfo: PricingGetInfoResponse;
	cdrPurchase: CdrPurchaseResponse;
};

export const CdrPlatformEndpointInputSchemas = {
	cdrGetPrice: CdrGetPriceInputSchema,
	healthCheck: HealthCheckInputSchema,
	pricingGetInfo: PricingGetInfoInputSchema,
	cdrPurchase: CdrPurchaseInputSchema,
} as const;

export const CdrPlatformEndpointOutputSchemas = {
	cdrGetPrice: CdrGetPriceResponseSchema,
	healthCheck: HealthCheckResponseSchema,
	pricingGetInfo: PricingGetInfoResponseSchema,
	cdrPurchase: CdrPurchaseResponseSchema,
} as const;
