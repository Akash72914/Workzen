import { Suspense } from "react";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { FullPageState } from "@/components/auth/FullPageState";

// The screen lives in the layout, so it stays in place and can animate when the
// address changes between /login and /register.
export default function AuthLayout({ children }) {
    return (
        <Suspense fallback={<FullPageState loading />}>
            <AuthScreen />
            {children}
        </Suspense>
    );
}
