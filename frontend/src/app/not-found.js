import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata = { title: "Page not found" };

export default function NotFound() {
    return (
        <main className="full-page">
            <EmptyState action={<Button href="/">Go to overview</Button>} headingLevel={1} title="Page not found">
                The page may have been moved, or the link is incomplete.
            </EmptyState>
        </main>
    );
}
