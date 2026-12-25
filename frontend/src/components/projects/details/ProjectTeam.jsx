"use client";

import { useState } from "react";
import { FiX } from "react-icons/fi";
import { useToast } from "@/components/providers/ToastProvider";
import { LoadError } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CompactSelect, Select } from "@/components/ui/Field";
import { PROJECT_ROLE, PROJECT_ROLE_OPTIONS } from "@/constants/options";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { addProjectMember, removeProjectMember, updateProjectMemberRole } from "@/services/project.service";
import { getMembers } from "@/services/workspace.service";
import styles from "./styles/ProjectDetailsPage.module.css";

export function ProjectTeam({ onChanged, project }) {
  const { canManage, workspace } = useWorkspace();
  const toast = useToast();
  const [removing, setRemoving] = useState(null);

  async function changeRole(member, role) {
    try {
      await updateProjectMemberRole(workspace.id, project.id, member.id, role);
      toast.success(`${member.user.name} is now a ${PROJECT_ROLE[role].label.toLowerCase()}.`);
    } catch (failure) {
      toast.error(failure);
    }
    onChanged();
  }

  return (
    <Card>
      <CardHeader
        action={<Badge>{project.members.length}</Badge>}
        description="Viewers can read everything but change nothing."
        title="Project team"
      />
      <ul className={styles.members}>
        {project.members.map((member) => (
          <li key={member.id}>
            <Avatar name={member.user.name} />
            <strong>{member.user.name}</strong>
            {canManage ? (
              <>
                <CompactSelect
                  label={`Project role of ${member.user.name}`}
                  onChange={(event) => changeRole(member, event.target.value)}
                  options={PROJECT_ROLE_OPTIONS}
                  value={member.role}
                />
                <Button
                  aria-label={`Remove ${member.user.name} from the project`}
                  onClick={() => setRemoving(member)}
                  size="icon"
                  variant="ghost"
                >
                  <FiX aria-hidden="true" />
                </Button>
              </>
            ) : (
              <Badge tone={PROJECT_ROLE[member.role].tone}>{PROJECT_ROLE[member.role].label}</Badge>
            )}
          </li>
        ))}
      </ul>

      {canManage && <AddProjectMember onChanged={onChanged} project={project} workspaceId={workspace.id} />}

      {removing && (
        <ConfirmDialog
          confirmLabel="Remove from project"
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await removeProjectMember(workspace.id, project.id, removing.id);
            toast.success(`${removing.user.name} was removed from the project.`);
            onChanged();
          }}
          title={`Remove ${removing.user.name}?`}
        >
          Their open tasks in this project become unassigned.
        </ConfirmDialog>
      )}
    </Card>
  );
}

function AddProjectMember({ onChanged, project, workspaceId }) {
  const toast = useToast();
  const [form, setForm] = useState({ userId: "", role: "MEMBER" });
  const [busy, setBusy] = useState(false);
  const { data: members, error, reload } = useApi(`team-candidates:${workspaceId}`, () => getMembers(workspaceId));

  if (error) return <LoadError error={error} onRetry={reload} />;

  const joined = new Set(project.members.map((member) => member.user.id));
  const candidates = (members || []).filter((member) => !joined.has(member.user.id));

  if (candidates.length === 0) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);

    try {
      await addProjectMember(workspaceId, project.id, form);
      setForm({ userId: "", role: "MEMBER" });
      toast.success("Added to the project.");
      onChanged();
    } catch (failure) {
      toast.error(failure);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.addMember} onSubmit={handleSubmit}>
      <Select
        label="Add a member"
        onChange={(event) => setForm({ ...form, userId: event.target.value })}
        options={candidates.map(({ user }) => ({ label: user.name, value: user.id }))}
        placeholder="Choose a person"
        required
        value={form.userId}
      />
      <Select
        label="Project role"
        onChange={(event) => setForm({ ...form, role: event.target.value })}
        options={PROJECT_ROLE_OPTIONS}
        value={form.role}
      />
      <Button busy={busy} type="submit" variant="secondary">Add</Button>
    </form>
  );
}
