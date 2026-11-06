import type { ApiClient } from '../http';
import type { Tenant, TenantVerification } from '../types';

export function tenantApi(client: ApiClient) {
  return {
    get(tenantId: string): Promise<Tenant> {
      return client.get<Tenant>(`/tenants/${encodeURIComponent(tenantId)}`);
    },

    rename(tenantId: string, name: string): Promise<Tenant> {
      return client.patch<Tenant>(`/tenants/${encodeURIComponent(tenantId)}`, {
        body: { name },
      });
    },

    verify(tenantId: string): Promise<TenantVerification> {
      return client.get<TenantVerification>(
        `/tenants/${encodeURIComponent(tenantId)}/verification`,
      );
    },
  };
}

export type TenantApi = ReturnType<typeof tenantApi>;
