import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { AuthForm } from '../../components/AuthForm'
import { Button, Field, Notice, TextLink } from '../../components/ui'
import { useSession } from '../../lib/session'
import { space } from '../../lib/theme'

export default function LoginScreen() {
  const { signIn, hasExpired } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const login = useMutation({ mutationFn: () => signIn(email.trim(), password) })
  const canSubmit = email.trim() !== '' && password !== ''

  return (
    <AuthForm
      title="Welcome back"
      subtitle="Log in to start your shift."
      footer={{ text: 'New here?', link: 'Create an account', onPress: () => router.navigate('/register') }}
    >
      {login.error
        ? <Notice tone="danger">{login.error.message}</Notice>
        : hasExpired && <Notice tone="info">Your session has expired. Log in again to continue.</Notice>}
      <View style={{ gap: space.lg }}>
        <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" placeholder="you@company.com" />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          onSubmitEditing={() => canSubmit && login.mutate()}
        />
        <View style={{ alignSelf: 'flex-end' }}>
          <TextLink label="Forgot password?" onPress={() => router.navigate('/forgot-password')} />
        </View>
      </View>
      <Button label="Log in" size="large" loading={login.isPending} disabled={!canSubmit} onPress={() => login.mutate()} />
    </AuthForm>
  )
}
