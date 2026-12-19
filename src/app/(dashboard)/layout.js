import AuthGate from "@/features/auth/components/AuthGate";
import DashboardShell from "@/components/layout/DashboardShell";

export default function DashboardLayout({ children }) {
  return (
    <AuthGate>
      <DashboardShell>{children}</DashboardShell>
    </AuthGate>
  );
}
