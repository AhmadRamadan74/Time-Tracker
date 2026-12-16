import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { AuthForm, isEmail } from '../../components/AuthForm'
import { Button, Field, Notice } from '../../components/ui'
import { api } from '../../lib/api'
import { useSession } from '../../lib/session'
import { space } from '../../lib/theme'

export default function RegisterScreen() {
  const { signIn } = useSession()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showErrors, setShowErrors] = useState(false)

  const errors = {
    name: name.trim().length < 2 ? 'Enter your full name' : undefined,
    email: isEmail(email) ? undefined : 'Enter a valid email address',
    password: password.length < 8 ? 'Use at least 8 characters' : undefined,
  }
  const register = useMutation({
    mutationFn: async () => {
      await api('/auth/register', { method: 'POST', json: { name: name.trim(), email: email.trim(), password } })
      await signIn(email.trim(), password)
    },
  })
  const submit = () => {
    setShowErrors(true)
    if (!Object.values(errors).some(Boolean)) register.mutate()
  }

  return (
    <AuthForm
      title="Create your account"
      subtitle="Your manager plans your shifts once you’re in."
      footer={{ text: 'Already registered?', link: 'Log in', onPress: () => router.navigate('/login') }}
    >
      {register.error && <Notice tone="danger">{register.error.message}</Notice>}
      <View style={{ gap: space.lg }}>
        <Field label="Full name" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" error={showErrors ? errors.name : undefined} />
        <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" placeholder="you@company.com" error={showErrors ? errors.email : undefined} />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" placeholder="At least 8 characters" error={showErrors ? errors.password : undefined} onSubmitEditing={submit} />
      </View>
      <Button label="Create account" size="large" loading={register.isPending} onPress={submit} />
    </AuthForm>
  )
}
