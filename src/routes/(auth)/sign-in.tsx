import { z } from 'zod'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { getSession } from '@/lib/local-accounts'
import { SignIn } from '@/features/auth/sign-in'

const searchSchema = z.object({
  redirect: z.string().optional(),
})

export const Route = createFileRoute('/(auth)/sign-in')({
  beforeLoad: () => {
    if (getSession()) {
      throw redirect({ to: '/' })
    }
  },
  component: SignIn,
  validateSearch: searchSchema,
})
