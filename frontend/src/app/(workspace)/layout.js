import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { WorkspaceProvider } from "@/context/WorkspaceContext";

export default function WorkspaceLayout({ children }) {
    return (
        <RequireAuth>
            <WorkspaceProvider>
                <DashboardShell>{children}</DashboardShell>
            </WorkspaceProvider>
        </RequireAuth>
    );
}
