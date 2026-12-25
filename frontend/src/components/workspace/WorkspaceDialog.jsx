"use client";

import { useRouter } from "next/navigation";
import { SlideOver } from "@/components/ui/SlideOver";
import { useToast } from "@/components/providers/ToastProvider";
import { useWorkspace } from "@/context/WorkspaceContext";
import { createWorkspace } from "@/services/workspace.service";
import { WorkspaceForm } from "./WorkspaceForm";

export function WorkspaceDialog({ onClose }) {
  const { reload, selectWorkspace } = useWorkspace();
  const router = useRouter();
  const toast = useToast();

  async function handleSubmit(details) {
    const workspace = await createWorkspace(details);
    selectWorkspace(workspace.id);
    reload();
    toast.success(`${workspace.name} is ready.`);
    onClose();
    router.push("/");
  }

  return (
    <SlideOver
      description="A workspace holds your projects and the people you work with."
      onClose={onClose}
      title="New workspace"
      variant="center"
    >
      <WorkspaceForm inDialog onSubmit={handleSubmit} submitLabel="Create workspace" />
    </SlideOver>
  );
}
