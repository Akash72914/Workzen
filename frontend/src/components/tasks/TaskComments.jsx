"use client";

import { useState } from "react";
import { FiMessageSquare } from "react-icons/fi";
import { useToast } from "@/components/providers/ToastProvider";
import { LoadError } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, Loading } from "@/components/ui/EmptyState";
import { Textarea } from "@/components/ui/Field";
import { SlideOverBody, SlideOverFooter } from "@/components/ui/SlideOver";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { addComment, deleteComment, getComments, updateComment } from "@/services/task.service";
import { timeAgo } from "@/utils/format";
import styles from "./styles/TaskComments.module.css";

export function TaskComments({ canWrite, onChanged, projectId, taskId }) {
  const { user } = useAuth();
  const { workspace } = useWorkspace();
  const toast = useToast();
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const scope = [workspace.id, projectId, taskId];
  const { data: comments, error, loading, reload } = useApi(`comments:${taskId}`, () => getComments(...scope));

  async function save(action, onSaved) {
    setBusy(true);

    try {
      await action();
      onSaved();
      reload();
      onChanged();
    } catch (failure) {
      toast.error(failure);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SlideOverBody>
        {loading && <Loading label="Loading comments" />}
        {error && <LoadError error={error} onRetry={reload} />}
        {comments?.length === 0 && (
          <EmptyState icon={FiMessageSquare} title="No comments yet">
            {canWrite ? "Start the conversation below." : "Comments from the team appear here."}
          </EmptyState>
        )}
        <ul className={styles.list}>
          {(comments || []).map((comment) => (
            <li key={comment.id}>
              <Avatar name={comment.user.name} size="small" />
              <div>
                <p className={styles.meta}>
                  <strong>{comment.user.name}</strong>
                  <time dateTime={comment.createdAt}>{timeAgo(comment.createdAt)}</time>
                  {comment.updatedAt !== comment.createdAt && <span>edited</span>}
                </p>
                {editing?.id === comment.id ? (
                  <form
                    className={styles.edit}
                    onSubmit={(event) => {
                      event.preventDefault();
                      save(() => updateComment(...scope, comment.id, editing.content), () => setEditing(null));
                    }}
                  >
                    <Textarea
                      label="Edit comment"
                      maxLength={2000}
                      onChange={(event) => setEditing({ ...editing, content: event.target.value })}
                      required
                      rows={3}
                      value={editing.content}
                    />
                    <div className={styles.actions}>
                      <Button busy={busy} size="small" type="submit">Save</Button>
                      <Button onClick={() => setEditing(null)} size="small" variant="ghost">Cancel</Button>
                    </div>
                  </form>
                ) : (
                  <p className={styles.content}>{comment.content}</p>
                )}
                {canWrite && comment.userId === user.id && editing?.id !== comment.id && (
                  <div className={styles.actions}>
                    <Button onClick={() => setEditing({ id: comment.id, content: comment.content })} size="small" variant="ghost">
                      Edit
                    </Button>
                    <Button onClick={() => setDeleting(comment)} size="small" variant="ghost">Delete</Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </SlideOverBody>
      {canWrite && (
        <form
          className={styles.composer}
          onSubmit={(event) => {
            event.preventDefault();
            save(() => addComment(...scope, draft), () => setDraft(""));
          }}
        >
          <SlideOverFooter>
            <Textarea
              className={styles.input}
              label="Add a comment"
              maxLength={2000}
              onChange={(event) => setDraft(event.target.value)}
              required
              rows={2}
              value={draft}
            />
            <Button busy={busy} disabled={!draft.trim()} type="submit">Send</Button>
          </SlideOverFooter>
        </form>
      )}
      {deleting && (
        <ConfirmDialog
          confirmLabel="Delete comment"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await deleteComment(...scope, deleting.id);
            reload();
            onChanged();
          }}
          title="Delete this comment?"
        >
          This cannot be undone.
        </ConfirmDialog>
      )}
    </>
  );
}
