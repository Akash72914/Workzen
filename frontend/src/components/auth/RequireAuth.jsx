"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { FullPageState } from "./FullPageState";

export function RequireAuth({ children }) {
  const { retry, status, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isSignedOut = status === "ready" && !user;

  useEffect(() => {
    if (!isSignedOut) return;

    const next = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname)}`;
    router.replace(`/login${next}`);
  }, [isSignedOut, pathname, router]);

  if (status === "error") return <FullPageState onRetry={retry} />;
  if (!user) return <FullPageState loading />;

  return children;
}
