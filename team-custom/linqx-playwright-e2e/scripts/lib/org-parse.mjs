function asRecord(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function orgNameFrom(record) {
  const name = String(record.organizationName ?? record.organization ?? '').trim();
  return name || null;
}

export function parseCurrentOrg(payload, source = 'api') {
  const record = asRecord(payload);
  if (!record) return null;
  const name = orgNameFrom(record);
  if (!name && !record.organizationId) return null;
  if (!name) return null;
  return {
    organizationId: record.organizationId ?? null,
    name,
    organizationType: record.organizationType ?? null,
    source,
  };
}

export function parseLocalStorageUser(raw) {
  if (raw == null || String(raw).trim() === '') return null;
  try {
    return parseCurrentOrg(JSON.parse(String(raw)), 'localStorage');
  } catch {
    return null;
  }
}
