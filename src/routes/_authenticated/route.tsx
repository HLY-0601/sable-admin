import { createFileRoute, redirect } from '@tanstack/react-router'
import { getSession } from '@/lib/local-accounts'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({ location }) => {
    // 本地会话不存在 → 先去登录（登录后带 redirect 回来）
    if (!getSession()) {
      throw redirect({
        to: '/sign-in',
        search: { redirect: location.pathname + location.searchStr },
      })
    }
  },
  component: AuthenticatedLayout,
})
