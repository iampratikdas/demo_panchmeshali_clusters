import { appConfig } from "@/lib/config/env";
import { getStoredToken } from "@/lib/auth/token";
import {
  ApiClientError,
  type ApiErrorPayload,
  type ApiRequestConfig,
  type ApiResponse,
} from "@/lib/api/types";

const DEFAULT_TIMEOUT_MS = 12_000;

class ApiClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  private buildUrl(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined>
  ): string {
    const normalizedPath = endpoint.startsWith("/")
      ? endpoint
      : `/${endpoint}`;
    const url = new URL(`${this.baseUrl}${normalizedPath}`);

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      });
    }

    return url.toString();
  }

  private buildHeaders(customHeaders?: Record<string, string>): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...customHeaders,
    };

    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return headers;
  }

  private async request<T>(
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    endpoint: string,
    body?: unknown,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    const controller = new AbortController();
    const timeoutMs = config?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    if (config?.signal) {
      config.signal.addEventListener("abort", () => controller.abort(), {
        once: true,
      });
    }

    try {
      const response = await fetch(this.buildUrl(endpoint, config?.params), {
        method,
        headers: this.buildHeaders(config?.headers),
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const contentType = response.headers.get("content-type") ?? "";
      const isJson = contentType.includes("application/json");
      const payload = isJson ? await response.json() : null;

      if (!response.ok) {
        const errorBody = payload as Partial<ApiErrorPayload> | null;
        throw new ApiClientError(
          response.status,
          errorBody?.code ?? `HTTP_${response.status}`,
          errorBody?.message ??
            `Request failed with status ${response.status}.`,
          errorBody?.details
        );
      }

      return payload as ApiResponse<T>;
    } catch (error) {
      if (error instanceof ApiClientError) {
        throw error;
      }
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new ApiClientError(
          408,
          "REQUEST_TIMEOUT",
          "The request timed out. Please try again."
        );
      }
      throw new ApiClientError(
        0,
        "NETWORK_ERROR",
        "Unable to reach the Smart Waiter server."
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  get<T>(endpoint: string, config?: ApiRequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>("GET", endpoint, undefined, config);
  }

  post<T>(
    endpoint: string,
    body?: unknown,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>("POST", endpoint, body, config);
  }

  put<T>(
    endpoint: string,
    body?: unknown,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>("PUT", endpoint, body, config);
  }

  patch<T>(
    endpoint: string,
    body?: unknown,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>("PATCH", endpoint, body, config);
  }

  delete<T>(
    endpoint: string,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>("DELETE", endpoint, undefined, config);
  }
}

export const apiClient = new ApiClient(appConfig.apiBaseUrl);
