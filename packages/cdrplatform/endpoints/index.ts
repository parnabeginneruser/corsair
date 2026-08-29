import { getPrice as cdrGetPrice, purchase as cdrPurchase } from './cdr';
import { check as healthCheck } from './health';
import { getInfo as pricingGetInfo } from './pricing';

export const Cdr = {
	getPrice: cdrGetPrice,
	purchase: cdrPurchase,
};

export const Health = {
	check: healthCheck,
};

export const Pricing = {
	getInfo: pricingGetInfo,
};

export * from './types';
