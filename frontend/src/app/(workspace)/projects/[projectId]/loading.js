import { Loading } from "@/components/ui/EmptyState";

// Lets Next.js prefetch this page, so that a click on a project responds at once.
export default function ProjectLoading() {
    return <Loading label="Loading project" rows={4} />;
}
