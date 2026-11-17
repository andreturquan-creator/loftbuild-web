import type { ApiClient } from '../http';
import type {
  AddMemberInput,
  ClientAccount,
  CreateClientAccountInput,
  Tenant,
  TenantListResponse,
  TenantMember,
  TenantVerification,
} from '../types';

export function tenantApi(client: ApiClient) {
  return {
    get(tenantId: string): Promise<Tenant> {
      return client.get<Tenant>(`/tenants/${encodeURIComponent(tenantId)}`);
    },

    /** Platform-admin client book. Requires `tenant:list`. */
    list(limit = 50): Promise<TenantListResponse> {
      return client.get<TenantListResponse>('/tenants', { query: { limit } });
    },

    /** Provisions a workspace and its first owner login atomically. */
    createClientAccount(input: CreateClientAccountInput): Promise<ClientAccount> {
      return client.post<ClientAccount>('/tenants', { body: input });
    },

    addMember(tenantId: string, input: AddMemberInput): Promise<TenantMember> {
      return client.post<TenantMember>(`/tenants/${encodeURIComponent(tenantId)}/members`, {
        body: input,
      });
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
