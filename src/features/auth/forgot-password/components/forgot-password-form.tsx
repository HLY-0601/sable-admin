import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { ArrowRight, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { resetPasswordWithRecovery } from '@/lib/local-accounts'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'
import { RecoveryCodeDialog } from '../../components/recovery-code-dialog'

const formSchema = z
  .object({
    email: z.email({
      error: (iss) => (iss.input === '' ? 'Please enter your email.' : undefined),
    }),
    recoveryCode: z.string().min(1, 'Please enter your recovery code.'),
    password: z
      .string()
      .min(1, 'Please enter your new password.')
      .min(7, 'Password must be at least 7 characters long.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match.",
    path: ['confirmPassword'],
  })

export function ForgotPasswordForm({
  className,
  ...props
}: React.HTMLAttributes<HTMLFormElement>) {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [newRecoveryCode, setNewRecoveryCode] = useState<string | null>(null)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      recoveryCode: '',
      password: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)
    const result = await resetPasswordWithRecovery(
      data.email,
      data.recoveryCode,
      data.password
    )
    setIsLoading(false)

    if (!result.ok) {
      if (result.error === 'no-account') {
        form.setError('email', {
          message: 'No local account with this email.',
        })
      } else {
        form.setError('recoveryCode', {
          message: 'That recovery code does not match this account.',
        })
      }
      return
    }

    toast.success('Password reset. Sign in with your new password.')
    if (result.newRecoveryCode) {
      // 恢复码已轮换，新码只显示一次，确认后再回登录页
      setNewRecoveryCode(result.newRecoveryCode)
    } else {
      navigate({ to: '/sign-in' })
    }
  }

  return (
    <>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className={cn('grid gap-2', className)}
          {...props}
        >
          <FormField
            control={form.control}
            name='email'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input placeholder='name@example.com' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='recoveryCode'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Recovery Code</FormLabel>
                <FormControl>
                  <Input placeholder='XXXX-XXXX-XX' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='password'
            render={({ field }) => (
              <FormItem>
                <FormLabel>New Password</FormLabel>
                <FormControl>
                  <PasswordInput placeholder='********' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='confirmPassword'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Confirm New Password</FormLabel>
                <FormControl>
                  <PasswordInput placeholder='********' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button className='mt-2' disabled={isLoading}>
            Reset Password
            {isLoading ? <Loader2 className='animate-spin' /> : <ArrowRight />}
          </Button>
        </form>
      </Form>
      <RecoveryCodeDialog
        open={newRecoveryCode !== null}
        code={newRecoveryCode ?? ''}
        onConfirm={() => {
          setNewRecoveryCode(null)
          navigate({ to: '/sign-in' })
        }}
      />
    </>
  )
}
