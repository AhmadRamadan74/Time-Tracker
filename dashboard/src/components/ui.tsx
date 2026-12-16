import { CloudOff, LoaderCircle, X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import type { TimeEntry } from '../lib/types.ts'

const join = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(' ')

const BUTTON_KINDS = {
  primary: 'bg-primary text-on-primary hover:opacity-90',
  secondary: 'border border-line bg-surface hover:bg-canvas',
  danger: 'bg-danger-soft text-danger hover:opacity-85',
}
type ButtonProps = ComponentProps<'button'> & { kind?: keyof typeof BUTTON_KINDS; size?: 'sm' | 'md'; icon?: LucideIcon; loading?: boolean }
export const Button = ({ kind = 'primary', size = 'md', icon: Icon, loading, disabled, children, className, ...props }: ButtonProps) => (
  <button
    type="button"
    disabled={disabled || loading}
    className={join(
      'inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition disabled:opacity-50',
      size === 'sm' ? 'h-9 px-3 text-sm' : 'h-11 px-4', BUTTON_KINDS[kind], className,
    )}
    {...props}
  >
    {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : Icon && <Icon className="size-4" aria-hidden />}
    {children}
  </button>
)

export const IconButton = ({ label, icon: Icon, className, ...props }: ComponentProps<'button'> & { label: string; icon: LucideIcon }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={join('grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-surface transition hover:bg-canvas disabled:opacity-40', className)}
    {...props}
  >
    <Icon className="size-5" aria-hidden />
  </button>
)

const CONTROL = 'h-11 w-full rounded-xl border border-line bg-surface px-3 text-ink placeholder:text-muted focus:border-primary focus:outline-none disabled:opacity-60'
export const Input = (props: ComponentProps<'input'>) => <input {...props} className={CONTROL} />
export const Select = (props: ComponentProps<'select'>) => <select {...props} className={CONTROL} />
export const Textarea = (props: ComponentProps<'textarea'>) => <textarea rows={3} {...props} className={join(CONTROL, 'h-auto py-2.5')} />

export const Field = ({ label, className, children }: { label: string; className?: string; children: ReactNode }) => (
  <label className={join('grid gap-1.5 text-sm font-medium', className)}>
    {label}
    {children}
  </label>
)

export const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <section className={join('rounded-2xl border border-line bg-surface', className)}>{children}</section>
)

export const PageHeader = ({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) => (
  <header className="flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="text-muted">{subtitle}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
  </header>
)

const TONES = {
  success: 'bg-primary-soft text-primary',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
}
type Tone = keyof typeof TONES

export const Badge = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span className={join('inline-flex items-center rounded-lg px-2 py-0.5 text-[13px] font-medium whitespace-nowrap', TONES[tone])}>{children}</span>
)

export const Notice = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <p role="status" className={join('rounded-xl px-4 py-3 text-sm', TONES[tone])}>{children}</p>
)

export const EntryStatusBadge = ({ entry }: { entry: TimeEntry }) => {
  if (!entry.clock_out) return <Badge tone="info">Working now</Badge>
  return {
    pending: <Badge tone="warning">Pending</Badge>,
    approved: <Badge tone="success">Approved</Badge>,
    corrected: <Badge tone="info">Corrected</Badge>,
  }[entry.status]
}

export const Avatar = ({ name, url }: { name: string; url?: string | null }) => url
  ? <img src={url} alt="" className="size-9 shrink-0 rounded-full object-cover" />
  : (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-[13px] font-semibold text-primary">
      {name.split(' ').slice(0, 2).map((word) => word[0]).join('').toUpperCase()}
    </span>
  )

export const Skeleton = ({ className }: { className: string }) => (
  <div role="status" aria-label="Loading" className={join('animate-pulse rounded-2xl bg-line', className)} />
)

type EmptyProps = { icon: LucideIcon; title: string; text: string; children?: ReactNode }
export const EmptyState = ({ icon: Icon, title, text, children }: EmptyProps) => (
  <div className="grid justify-items-center gap-1 px-6 py-14 text-center">
    <span className="mb-2 grid size-14 place-items-center rounded-full bg-primary-soft text-primary"><Icon className="size-6" aria-hidden /></span>
    <p className="font-semibold">{title}</p>
    <p className="max-w-sm text-muted">{text}</p>
    {children && <div className="mt-3">{children}</div>}
  </div>
)

export const ErrorState = ({ error, onRetry }: { error: Error; onRetry: () => void }) => (
  <EmptyState icon={CloudOff} title="Couldn’t load this" text={error.message}>
    <Button kind="secondary" onClick={onRetry}>Try again</Button>
  </EmptyState>
)

/** Built on the native <dialog>, which brings the focus trap, Escape and the backdrop. Mount it to open it. */
export const Dialog = ({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) => {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current?.showModal(), [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onMouseDown={(event) => event.target === ref.current && onClose()}
      className="m-auto w-full max-w-md rounded-2xl bg-surface text-ink shadow-2xl backdrop:bg-black/50"
    >
      <div className="grid gap-5 p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <IconButton label="Close" icon={X} onClick={onClose} className="border-transparent" />
        </div>
        {children}
      </div>
    </dialog>
  )
}
