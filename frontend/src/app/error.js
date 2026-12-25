"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ErrorPage({ error }) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main className="full-page">
            <EmptyState
                action={<Button onClick={() => window.location.reload()}>Reload page</Button>}
                headingLevel={1}
                title="Something went wrong"
            >
                This page ran into a problem. Reloading usually fixes it.
            </EmptyState>
        </main>
    );
}
