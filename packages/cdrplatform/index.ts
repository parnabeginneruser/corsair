import type {
	AuthTypes,
	BindEndpoints,
	CorsairEndpoint,
	CorsairErrorHandler,
	CorsairPlugin,
	CorsairPluginContext,
	KeyBuilderContext,
	PickAuth,
	PluginAuthConfig,
	PluginPermissionsConfig,
	RequiredPluginEndpointMeta,
	RequiredPluginEndpointSchemas,
} from 'corsair/core';
import { AuthMissingError } from 'corsair/core';
import { Cdr, Health, Pricing } from './endpoints';
import type {
	CdrPlatformEndpointInputs,
	CdrPlatformEndpointOutputs,
} from './endpoints/types';
import {
	CdrPlatformEndpointInputSchemas,
	CdrPlatformEndpointOutputSchemas,
} from './endpoints/types';
import { errorHandlers } from './error-handlers';
import { CdrPlatformSchema } from './schema';

export type CdrPlatformPluginOptions = {
	authType?: PickAuth<'api_key'>;
	key?: string;
	hooks?: InternalCdrPlatformPlugin['hooks'];
	errorHandlers?: CorsairErrorHandler;
	permissions?: PluginPermissionsConfig<typeof cdrPlatformEndpointsNested>;
};

export type CdrPlatformContext = CorsairPluginContext<
	typeof CdrPlatformSchema,
	CdrPlatformPluginOptions
>;

export type CdrPlatformKeyBuilderContext =
	KeyBuilderContext<CdrPlatformPluginOptions>;

export type CdrPlatformBoundEndpoints = BindEndpoints<
	typeof cdrPlatformEndpointsNested
>;

type CdrPlatformEndpoint<K extends keyof CdrPlatformEndpointOutputs> =
	CorsairEndpoint<
		CdrPlatformContext,
		CdrPlatformEndpointInputs[K],
		CdrPlatformEndpointOutputs[K]
	>;

export type CdrPlatformEndpoints = {
	cdrGetPrice: CdrPlatformEndpoint<'cdrGetPrice'>;
	healthCheck: CdrPlatformEndpoint<'healthCheck'>;
	pricingGetInfo: CdrPlatformEndpoint<'pricingGetInfo'>;
	cdrPurchase: CdrPlatformEndpoint<'cdrPurchase'>;
};

const cdrPlatformEndpointsNested = {
	cdr: {
		getPrice: Cdr.getPrice,
		purchase: Cdr.purchase,
	},
	health: {
		check: Health.check,
	},
	pricing: {
		getInfo: Pricing.getInfo,
	},
} as const;

export const cdrPlatformEndpointSchemas = {
	'cdr.getPrice': {
		input: CdrPlatformEndpointInputSchemas.cdrGetPrice,
		output: CdrPlatformEndpointOutputSchemas.cdrGetPrice,
	},
	'cdr.purchase': {
		input: CdrPlatformEndpointInputSchemas.cdrPurchase,
		output: CdrPlatformEndpointOutputSchemas.cdrPurchase,
	},
	'health.check': {
		input: CdrPlatformEndpointInputSchemas.healthCheck,
		output: CdrPlatformEndpointOutputSchemas.healthCheck,
	},
	'pricing.getInfo': {
		input: CdrPlatformEndpointInputSchemas.pricingGetInfo,
		output: CdrPlatformEndpointOutputSchemas.pricingGetInfo,
	},
} as const satisfies RequiredPluginEndpointSchemas<
	typeof cdrPlatformEndpointsNested
>;

const defaultAuthType: AuthTypes = 'api_key' as const;

const cdrPlatformEndpointMeta = {
	'cdr.getPrice': {
		riskLevel: 'read',
		description:
			'Calculate the cost of carbon dioxide removal services for one or more methods and amounts in USD cents',
	},
	'cdr.purchase': {
		riskLevel: 'write',
		description: 'Initiate a purchase of carbon dioxide removal credits',
	},
	'health.check': {
		riskLevel: 'read',
		description:
			'Check CDR Platform service health, including API and database status',
	},
	'pricing.getInfo': {
		riskLevel: 'read',
		description:
			'Retrieve current pricing, fees, and billing thresholds for carbon removal',
	},
} as const satisfies RequiredPluginEndpointMeta<
	typeof cdrPlatformEndpointsNested
>;

export const cdrPlatformAuthConfig = {
	api_key: {
		account: ['one'] as const,
	},
} as const satisfies PluginAuthConfig;

export type BaseCdrPlatformPlugin<T extends CdrPlatformPluginOptions> =
	CorsairPlugin<
		'cdrplatform',
		typeof CdrPlatformSchema,
		typeof cdrPlatformEndpointsNested,
		Record<string, never>,
		T,
		typeof defaultAuthType,
		typeof cdrPlatformAuthConfig
	>;

export type InternalCdrPlatformPlugin =
	BaseCdrPlatformPlugin<CdrPlatformPluginOptions>;

export type ExternalCdrPlatformPlugin<T extends CdrPlatformPluginOptions> =
	BaseCdrPlatformPlugin<T>;

export function cdrplatform<const T extends CdrPlatformPluginOptions>(
	incomingOptions: CdrPlatformPluginOptions & T = {} as CdrPlatformPluginOptions &
		T,
): ExternalCdrPlatformPlugin<T> {
	const options = {
		...incomingOptions,
		authType: incomingOptions.authType ?? defaultAuthType,
	};
	return {
		id: 'cdrplatform',
		authConfig: cdrPlatformAuthConfig,
		schema: CdrPlatformSchema,
		options: options,
		hooks: options.hooks,
		endpoints: cdrPlatformEndpointsNested,
		webhooks: {},
		endpointMeta: cdrPlatformEndpointMeta,
		endpointSchemas: cdrPlatformEndpointSchemas,
		pluginWebhookMatcher: undefined,
		errorHandlers: {
			...errorHandlers,
			...options.errorHandlers,
		},
		keyBuilder: async (ctx: CdrPlatformKeyBuilderContext, source) => {
			if (source === 'endpoint' && options.key) {
				return options.key;
			}

			if (source === 'endpoint' && ctx.authType === 'api_key') {
				const res = await ctx.keys.get_api_key();
				if (res) return res;
			}

			const envKey = process.env.CDR_PLATFORM_API_KEY ?? process.env.CDRPLATFORM_API_KEY;
			if (envKey) return envKey;

			throw new AuthMissingError('cdrplatform', 'api_key');
		},
	} satisfies InternalCdrPlatformPlugin;
}

export type {
	BillingThresholds,
	CdrCurrency,
	CdrGetPriceInput,
	CdrGetPriceResponse,
	CdrOrderItemInput,
	CdrPlatformEndpointInputs,
	CdrPlatformEndpointOutputs,
	CdrPricedItem,
	CdrPurchaseInput,
	CdrPurchaseResponse,
	CdrRemovalMethod,
	CdrWeightUnit,
	FeeStructure,
	HealthCheckInput,
	HealthCheckResponse,
	MethodPricingInfo,
	PricingGetInfoInput,
	PricingGetInfoResponse,
} from './endpoints/types';

export {
	BillingThresholdsSchema,
	CdrCurrencySchema,
	CdrGetPriceInputSchema,
	CdrGetPriceResponseSchema,
	CdrOrderItemInputSchema,
	CdrPlatformEndpointInputSchemas,
	CdrPlatformEndpointOutputSchemas,
	CdrPricedItemSchema,
	CdrPurchaseInputSchema,
	CdrPurchaseResponseSchema,
	CdrRemovalMethodSchema,
	CdrWeightUnitSchema,
	FeeStructureSchema,
	HealthCheckInputSchema,
	HealthCheckResponseSchema,
	MethodPricingInfoSchema,
	PricingGetInfoInputSchema,
	PricingGetInfoResponseSchema,
} from './endpoints/types';
