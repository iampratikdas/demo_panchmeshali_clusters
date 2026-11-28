"use client";

import React from "react";
import { WaiterLayout } from "@/components/waiter/layout/WaiterLayout";
import { DashboardOverview } from "@/components/waiter/dashboard/DashboardOverview";

export default function WaiterDashboardPage() {
  return (
    <WaiterLayout>
      {({ snapshot }) => <DashboardOverview snapshot={snapshot} />}
    </WaiterLayout>
  );
}
