"use client";

import { startTransition, useActionState, type FormEvent } from "react";

// Como useActionState, pero el formulario NO se vacía al enviarlo: si hay un error o una posible duplicada,
// lo escrito se queda. (Con <form action={…}>, React vacía los campos después de cada envío.)
export function useFormAction<S extends object>(action: (state: Awaited<S>, form: FormData) => Promise<S>, initial: Awaited<S>) {
  const [state, run, pending] = useActionState<S, FormData>(action, initial);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => run(data));
  };
  return [state, onSubmit, pending] as const;
}
