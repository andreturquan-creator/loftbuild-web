import type { ApiClient } from '../http';
import { aiEngineApi } from './ai-engine';
import { billingApi } from './billing';
import { crmApi } from './crm';
import { discoveryApi } from './discovery';
import { outreachApi } from './outreach';
import { tenantApi } from './tenant';

/** The complete typed surface of the `/api/v1` gateway, by module. */
export function createApi(client: ApiClient) {
  return {
    tenant: tenantApi(client),
    discovery: discoveryApi(client),
    ai: aiEngineApi(client),
    outreach: outreachApi(client),
    billing: billingApi(client),
    crm: crmApi(client),
  };
}

export type Api = ReturnType<typeof createApi>;

export { aiEngineApi, billingApi, crmApi, discoveryApi, outreachApi, tenantApi };
