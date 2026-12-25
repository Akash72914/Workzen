"use client";

import { createContext, useContext, useState } from "react";
import { useApi } from "@/hooks/useApi";
import { getWorkspaces } from "@/services/workspace.service";
import { readStorage, writeStorage } from "@/utils/storage";

const WorkspaceContext = createContext(null);
const STORAGE_KEY = "workzen-workspace";

export function WorkspaceProvider({ children }) {
  const { data, error, loading, reload } = useApi("workspaces", getWorkspaces);
  const [selectedId, setSelectedId] = useState(() => readStorage(STORAGE_KEY));

  const workspaces = data || [];
  const workspace =
    workspaces.find((item) => item.id === selectedId) || workspaces[0] || null;

  const value = {
    workspaces,
    workspace,
    loading,
    error,
    reload,
    canManage: workspace?.role === "OWNER" || workspace?.role === "ADMIN",
    isOwner: workspace?.role === "OWNER",
    selectWorkspace: (workspaceId) => {
      writeStorage(STORAGE_KEY, workspaceId);
      setSelectedId(workspaceId);
    },
  };

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);

  if (!context) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }

  return context;
}
