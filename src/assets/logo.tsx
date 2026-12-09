import { cn } from '@/lib/utils'
import sableIcon from './sable-icon.png'

/** Sable 品牌标记：蓝龙图标（替换上游的线条 SVG 标记） */
export function Logo({ className }: { className?: string }) {
  return (
    <img
      src={sableIcon}
      alt='Sable'
      className={cn('size-6 rounded-[22%]', className)}
    />
  )
}
