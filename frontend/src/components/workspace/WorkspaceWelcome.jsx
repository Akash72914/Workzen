"use client";

import { FiLogOut } from "react-icons/fi";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { createWorkspace } from "@/services/workspace.service";
import { WorkspaceForm } from "./WorkspaceForm";

// Shown to people who do not belong to any workspace yet.
export function WorkspaceWelcome() {
  const { logout, user } = useAuth();
  const { reload, selectWorkspace } = useWorkspace();
  const toast = useToast();

  async function handleSubmit(details) {
    const workspace = await createWorkspace(details);
    selectWorkspace(workspace.id);
    reload();
  }

  return (
    <main className="full-page page-enter" style={{ padding: 20 }}>
      <Card className="stack" style={{ width: "min(480px, 100%)", padding: 30 }}>
        <PageHeader
          description={`Create a workspace to get started, or ask a teammate to add ${user.email} to theirs.`}
          title={`Welcome, ${user.name.split(" ")[0]}`}
        />
        <WorkspaceForm onSubmit={handleSubmit} submitLabel="Create workspace" />
        <div>
          <Button onClick={() => logout().catch(toast.error)} size="small" variant="ghost">
            <FiLogOut aria-hidden="true" /> Sign out
          </Button>
        </div>
      </Card>
    </main>
  );
}
