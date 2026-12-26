import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { WorkspaceProvider } from "@/context/WorkspaceContext";

// WorkspaceProvider is outside RequireAuth, so that the workspaces load together
// with the profile and not after it. RequireAuth still decides what is shown.
export default function WorkspaceLayout({ children }) {
    return (
        <WorkspaceProvider>
            <RequireAuth>
                <DashboardShell>{children}</DashboardShell>
            </RequireAuth>
        </WorkspaceProvider>
    );
}
