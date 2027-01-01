import { ArrowRightIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { loginFn } from "@/app/auth/auth.functions";
import { LoginSearchSchema } from "@/app/auth/auth.schema";
import { cacheControl } from "@/app/infra/cache/cache-control";
import { BackButton } from "@/components/back-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useIsHydrated } from "@/lib/use-is-hydrated";

import { PUBLIC_CACHE_CONTROL } from "./-common/constants";

const META: Array<React.JSX.IntrinsicElements["meta"]> = [
    { title: "Login | Kevin Von Erich Peredo" },
];

export const Route = createFileRoute("/(public)/login")({
    headers: () => cacheControl(PUBLIC_CACHE_CONTROL),
    head: () => ({ meta: META }),
    validateSearch: LoginSearchSchema,
    component: RouteComponent,
});

function RouteComponent() {
    const { from } = Route.useSearch();
    const login = useServerFn(loginFn);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const isHydrated = useIsHydrated();

    return (
        <main className="relative grid min-h-dvh place-items-center px-5 py-10">
            <div className="relative flex w-full max-w-[26rem] flex-col gap-4">
                <BackButton to="/" />
                <Card className="gap-7 py-6 [--card-spacing:--spacing(6)] sm:py-8 sm:[--card-spacing:--spacing(8)]">
                    <CardHeader className="gap-2">
                        <span className="mb-3 flex items-center gap-2 text-xs font-medium tracking-[.16em] text-mint uppercase">
                            <LockSimpleIcon size={16} /> Private access
                        </span>
                        <h1 className="text-4xl font-semibold tracking-tight text-foreground">
                            Sign in<span className="text-primary">.</span>
                        </h1>
                        <CardDescription className="text-sm">
                            Enter the admin password to manage the site.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            method="post"
                            onSubmit={async (event) => {
                                event.preventDefault();

                                const formData = new FormData(event.currentTarget);
                                const passwordEntry = formData.get("password");
                                const password =
                                    typeof passwordEntry === "string" ? passwordEntry : "";
                                if (!password.trim()) {
                                    setError("Please enter a password.");
                                    return;
                                }

                                setIsLoading(true);

                                try {
                                    await login({ data: { password, from } });
                                } catch {
                                    setError("Invalid password. Please try again.");
                                } finally {
                                    setIsLoading(false);
                                }
                            }}
                        >
                            <input
                                hidden
                                name="username"
                                defaultValue="username"
                                autoComplete="username"
                            />
                            <FieldGroup>
                                <Field>
                                    <FieldLabel
                                        htmlFor="password"
                                        className="text-sm tracking-wide text-foreground"
                                    >
                                        Password
                                    </FieldLabel>
                                    <Input
                                        id="password"
                                        name="password"
                                        type="password"
                                        autoComplete="current-password"
                                        placeholder="Enter password"
                                        className="h-11 px-3"
                                        aria-invalid={!!error}
                                        aria-describedby={error ? "password-error" : undefined}
                                        autoFocus
                                        onChange={() => setError(null)}
                                    />
                                    <FieldError id="password-error">{error}</FieldError>
                                </Field>
                            </FieldGroup>

                            <Button
                                type="submit"
                                size="xl"
                                isDisabled={isLoading || !isHydrated}
                                className="mt-6 w-full"
                            >
                                Continue
                                {isLoading ? (
                                    <Spinner data-icon="inline-end" />
                                ) : (
                                    <ArrowRightIcon data-icon="inline-end" />
                                )}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}
