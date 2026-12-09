import { createFileRoute, redirect } from '@tanstack/react-router'
import { getSession } from '@/lib/local-accounts'
import { SignUp } from '@/features/auth/sign-up'

export const Route = createFileRoute('/(auth)/sign-up')({
  beforeLoad: () => {
    if (getSession()) {
      throw redirect({ to: '/' })
    }
  },
  component: SignUp,
})
