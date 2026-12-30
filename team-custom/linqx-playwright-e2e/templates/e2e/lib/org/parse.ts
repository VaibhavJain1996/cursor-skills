export type CurrentOrg = {
  organizationId: string | null;
  name: string;
  organizationType: string | null;
  source: 'api' | 'localStorage';
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function orgNameFrom(record: Record<string, unknown>): string | null {
  const name = String(record.organizationName ?? record.organization ?? '').trim();
  return name || null;
}

export function parseCurrentOrg(payload: unknown, source: CurrentOrg['source'] = 'api'): CurrentOrg | null {
  const record = asRecord(payload);
  if (!record) return null;
  const name = orgNameFrom(record);
  if (!name) return null;
  return {
    organizationId: record.organizationId == null ? null : String(record.organizationId),
    name,
    organizationType: record.organizationType == null ? null : String(record.organizationType),
    source,
  };
}

export function parseLocalStorageUser(raw: string | null | undefined): CurrentOrg | null {
  if (raw == null || String(raw).trim() === '') return null;
  try {
    return parseCurrentOrg(JSON.parse(String(raw)), 'localStorage');
  } catch {
    return null;
  }
}
