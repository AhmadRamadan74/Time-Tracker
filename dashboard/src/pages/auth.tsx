import { useMutation } from '@tanstack/react-query'
import { Clock } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router'
import { Button, Field, Input, Notice } from '../components/ui.tsx'
import { api } from '../lib/api.ts'
import { useSession } from '../lib/session.tsx'
import { createRecoveryClient } from '../lib/supabase.ts'

type AuthPageProps = { title: string; subtitle: string; onSubmit?: () => void; children: ReactNode }
const AuthPage = ({ title, subtitle, onSubmit, children }: AuthPageProps) => {
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit?.()
  }
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <form onSubmit={submit} className="grid w-full max-w-sm gap-6">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary text-on-primary"><Clock className="size-7" aria-hidden /></span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-muted">{subtitle}</p>
        </div>
        {children}
      </form>
    </main>
  )
}

const textLink = 'justify-self-center font-semibold text-primary hover:underline'

export const LoginPage = () => {
  const { session, hasExpired, signIn } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const login = useMutation({ mutationFn: () => signIn(email.trim(), password), meta: { showsOwnError: true } })
  if (session) return <Navigate to="/" replace />
  return (
    <AuthPage title="Welcome back" subtitle="Log in with a manager or admin account." onSubmit={login.mutate}>
      {login.error
        ? <Notice tone="danger">{login.error.message}</Notice>
        : hasExpired && <Notice tone="info">Your session has expired. Log in again to continue.</Notice>}
      <div className="grid gap-4">
        <Field label="Email"><Input type="email" required autoComplete="email" autoFocus value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
        <Field label="Password"><Input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /></Field>
      </div>
      <Button type="submit" loading={login.isPending}>Log in</Button>
      <Link to="/forgot-password" className={textLink}>Forgot password?</Link>
    </AuthPage>
  )
}

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('')
  const request = useMutation({
    mutationFn: () => api<{ message: string }>('/auth/forgot-password', { method: 'POST', json: { email: email.trim() } }),
    meta: { showsOwnError: true },
  })
  return (
    <AuthPage title="Reset your password" subtitle="We’ll email you a link to choose a new one." onSubmit={request.mutate}>
      {request.error && <Notice tone="danger">{request.error.message}</Notice>}
      {request.data && <Notice tone="success">{request.data.message}.</Notice>}
      <Field label="Email"><Input type="email" required autoComplete="email" autoFocus value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
      <Button type="submit" loading={request.isPending}>Send reset link</Button>
      <Link to="/login" className={textLink}>Back to login</Link>
    </AuthPage>
  )
}

/** Target of the reset email, for dashboard and mobile users alike. */
export const ResetPasswordPage = () => {
  const [client] = useState(createRecoveryClient)
  const [isLinkValid, setIsLinkValid] = useState<boolean>()
  const [password, setPassword] = useState('')

  useEffect(() => {
    void client.auth.getSession().then(({ data }) => setIsLinkValid(data.session !== null))
  }, [client])

  const update = useMutation({
    mutationFn: async () => {
      const { error } = await client.auth.updateUser({ password })
      if (error) throw error
      await client.auth.signOut()
    },
    meta: { showsOwnError: true },
  })

  if (isLinkValid === undefined) return null
  if (update.isSuccess) {
    return (
      <AuthPage title="Password changed" subtitle="Log in with your new password, here or in the mobile app.">
        <Link to="/login" className="inline-flex h-11 items-center justify-center rounded-xl bg-primary font-semibold text-on-primary">Go to login</Link>
      </AuthPage>
    )
  }
  if (!isLinkValid) {
    return (
      <AuthPage title="This link no longer works" subtitle="Reset links expire and can be used once. Request a new one to continue.">
        <Link to="/forgot-password" className="inline-flex h-11 items-center justify-center rounded-xl bg-primary font-semibold text-on-primary">Request a new link</Link>
      </AuthPage>
    )
  }
  return (
    <AuthPage title="Choose a new password" subtitle="Use at least 8 characters." onSubmit={update.mutate}>
      {update.error && <Notice tone="danger">{update.error.message}</Notice>}
      <Field label="New password"><Input type="password" required minLength={8} maxLength={72} autoComplete="new-password" autoFocus value={password} onChange={(event) => setPassword(event.target.value)} /></Field>
      <Button type="submit" loading={update.isPending}>Save password</Button>
    </AuthPage>
  )
}
