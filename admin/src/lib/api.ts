// The pages' only way to the backend: through the BFF, which adds the session (see app/api/backend).
export type ApiResult<T> = {
  success: boolean;
  message?: string | null;
  errorCode?: string | null;
  statusCode: number;
  data?: T | null;
  errors?: Record<string, string[]> | null;
};

async function call<T>(url: string, method: string, body?: unknown): Promise<ApiResult<T>> {
  // A FormData body (file upload) sets its own multipart content type.
  const form = body instanceof FormData;
  const response = await fetch(url, {
    method,
    headers: body === undefined || form ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  }).catch(() => null);
  if (!response) return { success: false, statusCode: 0 };
  // An answer with no body of ours (a proxy's error page, an empty 401/403) still says which status it was.
  return ((await response.json().catch(() => null)) as ApiResult<T> | null) ?? { success: false, statusCode: response.status };
}

export const api = {
  get: <T>(path: string) => call<T>(`/api/backend/${path}`, "GET"),
  post: <T>(path: string, body?: unknown) => call<T>(`/api/backend/${path}`, "POST", body ?? {}),
  put: <T>(path: string, body?: unknown) => call<T>(`/api/backend/${path}`, "PUT", body ?? {}),
  del: <T>(path: string) => call<T>(`/api/backend/${path}`, "DELETE"),
  upload: <T>(path: string, form: FormData) => call<T>(`/api/backend/${path}`, "POST", form),
  // login, login/2fa, 2fa/enable, logout: the calls whose tokens the BFF keeps in cookies.
  session: <T>(action: string, body?: unknown) => call<T>(`/api/session/${action}`, "POST", body ?? {}),
};
