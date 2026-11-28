import type { Metadata } from "next";
import { LoginView } from "@/components/login/LoginView";

export const metadata: Metadata = {
  title: "Sign In — Smart Waiter",
  description: "Sign in to your Smart Waiter account and start serving smarter.",
};

export default function LoginPage() {
  return <LoginView />;
}
