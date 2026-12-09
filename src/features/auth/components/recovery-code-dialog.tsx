import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface RecoveryCodeDialogProps {
  open: boolean
  code: string
  onConfirm: () => void
}

/**
 * 恢复码只展示一次：本地账号没有邮件通道，忘记密码时只能凭恢复码重置。
 */
export function RecoveryCodeDialog({
  open,
  code,
  onConfirm,
}: RecoveryCodeDialogProps) {
  return (
    <AlertDialog open={open}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Save your recovery code</AlertDialogTitle>
          <AlertDialogDescription>
            This code is shown only once. If you forget your password, you can
            reset it with this code — there is no email recovery for local
            accounts.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className='rounded-md bg-muted px-4 py-3 text-center font-mono text-lg font-semibold tracking-widest select-all'>
          {code}
        </div>
        <AlertDialogFooter>
          <AlertDialogAction onClick={onConfirm}>
            I saved it
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
