import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Loader2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { IconFacebook, IconGithub } from '@/assets/brand-icons'
import { useAuthStore } from '@/stores/auth-store'
import {
  registerAccount,
  type LocalSession,
} from '@/lib/local-accounts'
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
    name: z
      .string()
      .min(1, 'Please enter your name.')
      .min(2, 'Name must be at least 2 characters.')
      .max(30, 'Name must not be longer than 30 characters.'),
    email: z.email({
      error: (iss) =>
        iss.input === '' ? 'Please enter your email.' : undefined,
    }),
    password: z
      .string()
      .min(1, 'Please enter your password.')
      .min(7, 'Password must be at least 7 characters long.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match.",
    path: ['confirmPassword'],
  })

export function SignUpForm({
  className,
  ...props
}: React.HTMLAttributes<HTMLFormElement>) {
  const [isLoading, setIsLoading] = useState(false)
  const [pending, setPending] = useState<{
    session: LocalSession
    recoveryCode: string
  } | null>(null)
  const navigate = useNavigate()
  const { auth } = useAuthStore()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)
    const result = await registerAccount(data.name, data.email, data.password)
    setIsLoading(false)

    if (!result.ok) {
      form.setError('email', {
        message: 'An account with this email already exists.',
      })
      return
    }
    // 先展示恢复码（只显示一次），确认保存后再进入控制台
    setPending({ session: result.session, recoveryCode: result.recoveryCode })
  }

  const finishSignUp = () => {
    if (!pending) return
    auth.setUser({
      accountNo: pending.session.accountId,
      email: pending.session.email,
      role: ['user'],
      exp: pending.session.exp,
    })
    auth.setAccessToken(pending.session.token)
    toast.success(`Account created. Welcome, ${pending.session.name}!`)
    setPending(null)
    navigate({ to: '/', replace: true })
  }

  const socialUnavailable = () =>
    toast.info(
      'Social sign-in is not available in local mode. Use a local account.'
    )

  return (
    <>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className={cn('grid gap-3', className)}
          {...props}
        >
          <FormField
            control={form.control}
            name='name'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input placeholder='Your name' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
            name='password'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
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
                <FormLabel>Confirm Password</FormLabel>
                <FormControl>
                  <PasswordInput placeholder='********' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button className='mt-2' disabled={isLoading}>
            {isLoading ? <Loader2 className='animate-spin' /> : <UserPlus />}
            Create Account
          </Button>

          <div className='relative my-2'>
            <div className='absolute inset-0 flex items-center'>
              <span className='w-full border-t' />
            </div>
            <div className='relative flex justify-center text-xs uppercase'>
              <span className='bg-background px-2 text-muted-foreground'>
                Or continue with
              </span>
            </div>
          </div>

          <div className='grid grid-cols-2 gap-2'>
            <Button
              variant='outline'
              className='w-full'
              type='button'
              disabled={isLoading}
              onClick={socialUnavailable}
            >
              <IconGithub className='h-4 w-4' /> GitHub
            </Button>
            <Button
              variant='outline'
              className='w-full'
              type='button'
              disabled={isLoading}
              onClick={socialUnavailable}
            >
              <IconFacebook className='h-4 w-4' /> Facebook
            </Button>
          </div>
        </form>
      </Form>
      <RecoveryCodeDialog
        open={pending !== null}
        code={pending?.recoveryCode ?? ''}
        onConfirm={finishSignUp}
      />
    </>
  )
}
