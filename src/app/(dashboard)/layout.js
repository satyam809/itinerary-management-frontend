import Header from "@/components/layout/Header";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import Sidebar from "@/components/layout/Sidebar";
import AuthGate from "@/features/auth/components/AuthGate";

export default function DashboardLayout({ children }) {
  return (
    <AuthGate>
    <div className="d-flex min-vh-100">
      <Sidebar />
      <div className="d-flex flex-column flex-grow-1">
        <Header />
        <Breadcrumbs />
        <div className="flex-grow-1 overflow-auto">{children}</div>
      </div>
    </div>
    </AuthGate>
  );
}
