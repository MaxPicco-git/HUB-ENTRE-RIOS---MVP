"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/app/actions/auth";
import { Field, TextInput } from "@/components/forms/fields";
import { Arrow } from "@/components/brand/mark";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="grid gap-5" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email" error={state.errors?.email}>
        {(p) => <TextInput {...p} name="email" type="email" inputMode="email" autoComplete="email" defaultValue={state.email} required />}
      </Field>
      <Field label="Contraseña" error={state.errors?.password}>
        {(p) => <TextInput {...p} name="password" type="password" autoComplete="current-password" required />}
      </Field>
      {state.message ? (
        <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-[0.9375rem] text-danger">
          {state.message}
        </p>
      ) : null}
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Ingresando…" : "Ingresar"} {!pending ? <Arrow className="size-4" /> : null}
      </button>
      <p className="text-sm text-text-faint">¿Olvidaste tu contraseña? Escribinos y te ayudamos a recuperarla.</p>
    </form>
  );
}
