"use client";

import { useActionState } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { runNow, sendSamples, toggleAutomation, type AutomationState } from "./actions";

const btn = "rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-50";

export function Toggle({ k, on, dict }: { k: string; on: boolean; dict: Dictionary }) {
  const t = dict.admin.automation;
  const [state, action, pending] = useActionState<AutomationState, FormData>(toggleAutomation, {});
  return (
    <form action={action} className="mt-4 flex items-center gap-3"
      onSubmit={(e) => { if (!on && !confirm(t.confirmOn)) e.preventDefault(); }}>
      <input type="hidden" name="key" value={k} />
      <input type="hidden" name="value" value={on ? "off" : "on"} />
      <button disabled={pending} className={`${btn} ${on ? "border border-forest-800/20 text-forest-800 hover:bg-sand-50" : "bg-forest-800 text-white hover:bg-forest-700"}`}>
        {on ? t.turnOff : t.turnOn}
      </button>
      {state.status === "denied" && <span className="text-sm text-red-700">{dict.admin.noPermission}</span>}
      {state.status === "error" && <span className="text-sm text-red-700">{state.message}</span>}
    </form>
  );
}

export function RunButtons({ dict }: { dict: Dictionary }) {
  const t = dict.admin.automation;
  const [run, runAction, running] = useActionState<AutomationState>(runNow, {});
  const [samples, samplesAction, sending] = useActionState<AutomationState>(sendSamples, {});
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-forest-800/10 pt-4">
      <form action={samplesAction}>
        <button disabled={sending} className={`${btn} border border-forest-800/20 text-forest-800 hover:bg-sand-50`}>{sending ? t.working : t.samples}</button>
      </form>
      <form action={runAction} onSubmit={(e) => { if (!confirm(t.confirmRun)) e.preventDefault(); }}>
        <button disabled={running} className={`${btn} bg-leaf-400 text-forest-900 hover:bg-leaf-500`}>{running ? t.working : t.runNow}</button>
      </form>
      {samples.status === "samples" && <span className="text-sm text-forest-700">{t.samplesSent}</span>}
      {run.status === "ran" && <span className="text-sm text-forest-700">{t.ranOk}</span>}
      {[run, samples].map((s, i) => s.status === "error" && <span key={i} className="text-sm text-red-700">{s.message}</span>)}
      {[run, samples].some((s) => s.status === "denied") && <span className="text-sm text-red-700">{dict.admin.noPermission}</span>}
    </div>
  );
}
