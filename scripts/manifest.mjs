// Per-browser manifests built from the single source manifest.json.
// Chromium keeps the cached-favicon permission; Firefox needs a permanent
// gecko id and the downloads permission for Sync, and cannot use `favicon`.
export function chromiumManifest(base) {
  return structuredClone(base);
}

export function firefoxManifest(base) {
  const manifest = structuredClone(base);
  manifest.permissions = ['activeTab', 'scripting', 'storage', 'downloads'];
  manifest.browser_specific_settings = {
    gecko: {
      id: 'vaultmarks@taxin404',
      strict_min_version: '115.0',
      // AMO refuses new submissions without a data-collection declaration.
      // Vaultmarks uploads nothing, so it collects no data.
      data_collection_permissions: { required: ['none'] },
    },
  };
  return manifest;
}