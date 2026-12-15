import type { OrganizationRole } from "@/features/crm/types";

export const READ_ONLY_MESSAGE = "Modo demonstração: esta conta possui acesso somente para leitura.";

export function canMutateOrganization(role: OrganizationRole) {
  return role !== "viewer";
}
