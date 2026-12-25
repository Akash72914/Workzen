import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = { title: "Sign in" };

export default async function LoginRoute({ searchParams }) {
    const { next } = await searchParams;

    return <AuthForm mode="login" next={typeof next === "string" ? next : ""} />;
}
