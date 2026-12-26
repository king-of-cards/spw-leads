/** Uses the sample data unless .env says VITE_USE_MOCK=false */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const NO_ANSWER =
  "The server is not answering. Check that it is running, then try again";

/** Sends one request to the Spring Boot backend and returns the JSON */
export async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      credentials: "include", // sends the login cookie
      // for a file, the browser writes the right header by itself
      headers:
        options.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    throw new ApiError(0, NO_ANSWER);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = typeof body?.detail === "string" ? body.detail : null;
    const fallback =
      response.status >= 500
        ? NO_ANSWER
        : `Request failed (${response.status})`;
    throw new ApiError(response.status, detail ?? fallback);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/** Small wait, so loading states can be seen with sample data */
export const pause = () => new Promise((resolve) => setTimeout(resolve, 250));
