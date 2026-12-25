"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/providers/ToastProvider";
import { LoadError } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Select } from "@/components/ui/Field";
import { WorkspaceForm } from "@/components/workspace/WorkspaceForm";
import { WORKSPACE_ROLES } from "@/constants/options";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import {
  deleteWorkspace,
  getMembers,
  leaveWorkspace,
  transferOwnership,
  updateWorkspace,
} from "@/services/workspace.service";
import styles from "./styles/SettingsPage.module.css";

export function WorkspaceSettings() {
  const { canManage, isOwner, reload, workspace } = useWorkspace();
  const router = useRouter();
  const toast = useToast();
  const [confirming, setConfirming] = useState(null);

  async function handleUpdate(changes) {
    await updateWorkspace(workspace.id, changes);
    reload();
    toast.success("Workspace updated.");
  }

  function leaveTo(message) {
    toast.success(message);
    reload();
    router.push("/");
  }

  return (
    <>
      <Card>
        <CardHeader
          description={
            canManage
              ? "Visible to everyone in this workspace."
              : `You are ${WORKSPACE_ROLES[workspace.role].label.toLowerCase()}. Only owners and admins can edit this.`
          }
          title="Workspace details"
        />
        <WorkspaceForm
          key={`${workspace.id}:${workspace.name}`}
          onSubmit={handleUpdate}
          readOnly={!canManage}
          submitLabel="Save workspace"
          workspace={workspace}
        />
      </Card>

      {isOwner && <TransferCard />}

      <Card>
        <CardHeader
          description={
            isOwner
              ? "Deletes every project, task and comment in it."
              : "You lose access to all of its projects."
          }
          title={isOwner ? "Delete workspace" : "Leave workspace"}
        />
        <Button onClick={() => setConfirming(isOwner ? "delete" : "leave")} variant="danger">
          {isOwner ? "Delete workspace" : "Leave workspace"}
        </Button>
      </Card>

      {confirming === "delete" && (
        <ConfirmDialog
          confirmLabel="Delete forever"
          onClose={() => setConfirming(null)}
          onConfirm={async () => {
            await deleteWorkspace(workspace.id);
            leaveTo(`${workspace.name} was deleted.`);
          }}
          title={`Delete ${workspace.name}?`}
        >
          All of its projects, tasks and comments are deleted for everyone. This cannot be undone.
        </ConfirmDialog>
      )}
      {confirming === "leave" && (
        <ConfirmDialog
          confirmLabel="Leave workspace"
          onClose={() => setConfirming(null)}
          onConfirm={async () => {
            await leaveWorkspace(workspace.id);
            leaveTo(`You left ${workspace.name}.`);
          }}
          title={`Leave ${workspace.name}?`}
        >
          Your open tasks become unassigned. An owner or admin has to add you again if you want to return.
        </ConfirmDialog>
      )}
    </>
  );
}

function TransferCard() {
  const { reload, workspace } = useWorkspace();
  const toast = useToast();
  const [userId, setUserId] = useState("");
  const [confirming, setConfirming] = useState(false);
  const { data: members, error, reload: reloadMembers } = useApi(`transfer:${workspace.id}`, () =>
    getMembers(workspace.id),
  );
  const candidates = (members || []).filter((member) => member.role !== "OWNER");
  const selected = candidates.find((member) => member.user.id === userId);

  return (
    <Card>
      <CardHeader description="A workspace has exactly one owner." title="Transfer ownership" />
      {error && <LoadError error={error} onRetry={reloadMembers} />}
      {members && candidates.length === 0 && (
        <p className={styles.muted}>Add another member first. Only members can become the owner.</p>
      )}
      {candidates.length > 0 && (
        <div className="stack">
          <Select
            label="New owner"
            onChange={(event) => setUserId(event.target.value)}
            options={candidates.map(({ user }) => ({ label: `${user.name} (${user.email})`, value: user.id }))}
            placeholder="Choose a member"
            value={userId}
          />
          <div>
            <Button disabled={!selected} onClick={() => setConfirming(true)} variant="secondary">
              Transfer ownership
            </Button>
          </div>
        </div>
      )}
      {confirming && selected && (
        <ConfirmDialog
          confirmLabel="Transfer"
          onClose={() => setConfirming(false)}
          onConfirm={async () => {
            await transferOwnership(workspace.id, userId);
            toast.success(`${selected.user.name} now owns ${workspace.name}.`);
            reload();
          }}
          title={`Make ${selected.user.name} the owner?`}
        >
          You become a regular member and only see the projects you belong to. Only the new owner can reverse this.
        </ConfirmDialog>
      )}
    </Card>
  );
}
