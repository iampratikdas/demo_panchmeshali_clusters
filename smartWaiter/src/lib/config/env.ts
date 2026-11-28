export interface AppConfig {
  appName: string;
  apiBaseUrl: string;
  authMode: "mock" | "api";
}

export const appConfig: AppConfig = {
  appName: process.env.NEXT_PUBLIC_APP_NAME || "Smart Waiter",
  apiBaseUrl:
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api/v1",
  authMode:
    process.env.NEXT_PUBLIC_AUTH_MODE === "api" ? "api" : "mock",
};
