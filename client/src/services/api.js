const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

async function request(path, options = {}) {
  const { body, headers = {}, rawResponse = false, ...rest } = options;
  const isBinary = body instanceof ArrayBuffer || body instanceof Blob || body instanceof File || body instanceof Uint8Array;
  const isFormData = body instanceof FormData;
  const config = {
    credentials: 'include',
    headers: {
      ...(body && !isFormData && !isBinary ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body ? { body: isFormData || isBinary ? body : JSON.stringify(body) } : {}),
    ...rest,
  };

  const response = await fetch(`${API_BASE}${path}`, config);
  if (rawResponse) {
    if (!response.ok) {
      throw new Error(`Request failed (${response.status})`);
    }
    return response;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.details = data.details;
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => request(path, { method: 'GET' }),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
  downloadBlob: async (path) => {
    const res = await request(path, { method: 'GET', rawResponse: true });
    return res.blob();
  },
  uploadRaw: (path, fileOrBuffer) =>
    request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: fileOrBuffer,
    }),
};

