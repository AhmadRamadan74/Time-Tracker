import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useState } from 'react'
import { AuthForm, isEmail } from '../../components/AuthForm'
import { Button, Field, Notice } from '../../components/ui'
import { api } from '../../lib/api'

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('')
  const request = useMutation({
    mutationFn: () => api<{ message: string }>('/auth/forgot-password', { method: 'POST', json: { email: email.trim() } }),
  })
  return (
    <AuthForm
      title="Reset your password"
      subtitle="We’ll email you a link to choose a new one."
      footer={{ text: 'Remembered it?', link: 'Log in', onPress: () => router.navigate('/login') }}
    >
      {request.error && <Notice tone="danger">{request.error.message}</Notice>}
      {request.data && <Notice tone="success">{`${request.data.message}.`}</Notice>}
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" placeholder="you@company.com" />
      <Button label="Send reset link" size="large" loading={request.isPending} disabled={!isEmail(email)} onPress={() => request.mutate()} />
    </AuthForm>
  )
}
