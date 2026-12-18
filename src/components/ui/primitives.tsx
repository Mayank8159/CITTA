"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

export function Drawer({ title, trigger, children, open, onOpenChange, side = "right" }: {
  title: string; trigger?: ReactElement; children: ReactNode; open?: boolean;
  onOpenChange?: (open: boolean) => void; side?: "left" | "right";
}) {
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay"/>
      <Dialog.Content className={`dialog-panel ${side}`} aria-describedby={undefined}>
        <div className="dialog-heading"><Dialog.Title>{title}</Dialog.Title><Dialog.Close className="icon-button" aria-label="Close panel"><X size={20}/></Dialog.Close></div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

export function Confirm({ title, description, action, trigger }: { title: string; description: string; action: () => void; trigger: ReactElement }) {
  return <Dialog.Root>
    <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="dialog-overlay"/>
      <Dialog.Content className="confirm">
        <Dialog.Title>{title}</Dialog.Title><Dialog.Description>{description}</Dialog.Description>
        <div className="cluster"><Dialog.Close className="button secondary">Cancel</Dialog.Close><Dialog.Close className="button danger" onClick={action}>Confirm</Dialog.Close></div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
export function PageIntro({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  return <header className="page-intro"><div className="eyebrow"><i/>{label}</div><h1>{title}</h1><p>{children}</p></header>;
}
export function Range({ label, value, onChange, min = 0, max = 1, step = .01, suffix = "" }: {
  label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; suffix?: string;
}) {
  return <label className="range"><span>{label}<output>{step < 1 ? value.toFixed(step === .01 ? 2 : 1) : value}{suffix}</output></span>
    <input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))}/>
  </label>;
}
export function Toggle({ label, detail, checked, onChange }: { label: string; detail: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="toggle-row"><span><strong>{label}</strong><small>{detail}</small></span><input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)}/></label>;
}
