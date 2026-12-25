"use client";

import { useState } from "react";
import { FiUserPlus } from "react-icons/fi";
import { useToast } from "@/components/providers/ToastProvider";
import { Alert, LoadError } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Loading } from "@/components/ui/EmptyState";
import { CompactSelect, Input, Select } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { SlideOver, SlideOverBody, SlideOverFooter } from "@/components/ui/SlideOver";
import { Table, Td, Th, THead, Tr } from "@/components/ui/Table";
import { WORKSPACE_ROLES } from "@/constants/options";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { getErrorMessage } from "@/services/api";
import { addMember, getMembers, removeMember, updateMemberRole } from "@/services/workspace.service";
import { formatDay } from "@/utils/format";
import styles from "./styles/MembersPage.module.css";

const ROLE_OPTIONS = [
  { label: "Member", value: "MEMBER" },
  { label: "Admin", value: "ADMIN" },
];

export function MembersPage() {
  const { user } = useAuth();
  const { canManage, isOwner, workspace } = useWorkspace();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const { data: members, error, loading, reload } = useApi(`members:${workspace.id}`, () =>
    getMembers(workspace.id),
  );

  async function changeRole(member, role) {
    try {
      await updateMemberRole(workspace.id, member.id, role);
      toast.success(`${member.user.name} is now ${role === "ADMIN" ? "an admin" : "a member"}.`);
    } catch (failure) {
      toast.error(failure);
    }
    reload();
  }

  return (
    <div className="stack">
      <PageHeader
        actions={
          canManage && (
            <Button onClick={() => setAdding(true)}>
              <FiUserPlus aria-hidden="true" /> Add member
            </Button>
          )
        }
        description={`Everyone who belongs to ${workspace.name}.`}
        title="Members"
      />
      {loading && <Loading label="Loading members" />}
      {error && <LoadError error={error} onRetry={reload} />}
      {members && (
        <Table label="Workspace members">
          <THead>
            <Th>Name</Th>
            <Th>Role</Th>
            <Th>Joined</Th>
            {isOwner && <Th><span className="sr-only">Actions</span></Th>}
          </THead>
          <tbody>
            {members.map((member) => {
              const editable = isOwner && member.role !== "OWNER";

              return (
                <Tr key={member.id}>
                  <Td>
                    <span className={styles.person}>
                      <Avatar name={member.user.name} />
                      <span>
                        <strong>
                          {member.user.name}
                          {member.user.id === user.id && " (you)"}
                        </strong>
                        <small>{member.user.email}</small>
                      </span>
                    </span>
                  </Td>
                  <Td label="Role">
                    {editable ? (
                      <CompactSelect
                        label={`Role of ${member.user.name}`}
                        onChange={(event) => changeRole(member, event.target.value)}
                        options={ROLE_OPTIONS}
                        value={member.role}
                      />
                    ) : (
                      <Badge tone={WORKSPACE_ROLES[member.role].tone}>
                        {WORKSPACE_ROLES[member.role].label}
                      </Badge>
                    )}
                  </Td>
                  <Td label="Joined">{formatDay(member.createdAt)}</Td>
                  {isOwner && (
                    <Td className={styles.actions}>
                      {editable && (
                        <Button
                          aria-label={`Remove ${member.user.name}`}
                          onClick={() => setRemoving(member)}
                          size="small"
                          variant="danger"
                        >
                          Remove
                        </Button>
                      )}
                    </Td>
                  )}
                </Tr>
              );
            })}
          </tbody>
        </Table>
      )}

      {adding && (
        <AddMemberDialog
          onAdded={reload}
          onClose={() => setAdding(false)}
          workspaceId={workspace.id}
        />
      )}
      {removing && (
        <ConfirmDialog
          confirmLabel="Remove member"
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await removeMember(workspace.id, removing.id);
            toast.success(`${removing.user.name} was removed.`);
            reload();
          }}
          title={`Remove ${removing.user.name}?`}
        >
          They lose access to every project in this workspace, and their open tasks become unassigned.
        </ConfirmDialog>
      )}
    </div>
  );
}

function AddMemberDialog({ onAdded, onClose, workspaceId }) {
  const toast = useToast();
  const [form, setForm] = useState({ email: "", role: "MEMBER" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      await addMember(workspaceId, form);
      toast.success(`${form.email} was added.`);
      onAdded();
      onClose();
    } catch (failure) {
      setError(getErrorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <SlideOver
      description="They need a Workzen account with this email address."
      onClose={onClose}
      title="Add a member"
      variant="center"
    >
      <form onSubmit={handleSubmit}>
        <SlideOverBody>
          {error && <Alert>{error}</Alert>}
          <Input label="Email" name="email" onChange={update} required type="email" value={form.email} />
          <Select
            hint="Admins can manage projects and add people. Members see the projects they are added to."
            label="Role"
            name="role"
            onChange={update}
            options={ROLE_OPTIONS}
            value={form.role}
          />
        </SlideOverBody>
        <SlideOverFooter>
          <Button onClick={onClose} variant="secondary">Cancel</Button>
          <Button busy={busy} type="submit">Add member</Button>
        </SlideOverFooter>
      </form>
    </SlideOver>
  );
}
