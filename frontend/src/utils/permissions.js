// Mirrors the rules the API enforces, only to hide controls that would fail.
export function getProjectRole({ canManage, project, user }) {
  const role = project.members.find((member) => member.user.id === user.id)?.role ?? null;

  return { role, canWrite: canManage || role === "MANAGER" || role === "MEMBER" };
}
