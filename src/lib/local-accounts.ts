/**
 * 本地账号系统（浏览器内）
 *
 * 账号与会话都存放在 localStorage，密码只保存加盐 SHA-256 哈希，不存明文。
 * 定位是「开箱能用的演示级真实账号」：注册、登录、改密、凭恢复码重置密码都真实生效，
 * 但数据只在当前浏览器里，换设备/清缓存即丢失，不等同于服务端账号系统。
 */

const ACCOUNTS_KEY = 'sable-admin:accounts:v1'
const SESSION_KEY = 'sable-admin:session:v1'
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000 // 7 天

export interface LocalAccount {
  id: string
  name: string
  email: string
  salt: string
  hash: string
  recoverySalt: string
  recoveryHash: string
  createdAt: number
}

export interface LocalSession {
  token: string
  accountId: string
  name: string
  email: string
  exp: number
}

const randomHex = (bytes: number) => {
  const buf = new Uint8Array(bytes)
  crypto.getRandomValues(buf)
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('')
}

const sha256Hex = async (text: string) => {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(text)
  )
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('')
}

const hashWithSalt = (salt: string, secret: string) =>
  sha256Hex(`${salt}:${secret}`)

/** 生成易抄写的恢复码，如 K7QX-9MDP-4R（注册时只展示一次，只存哈希） */
const newRecoveryCode = () => {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const buf = new Uint8Array(10)
  crypto.getRandomValues(buf)
  const chars = Array.from(buf, (b) => alphabet[b % alphabet.length])
  return `${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars
    .slice(8)
    .join('')}`
}

const normalizeRecoveryCode = (code: string) =>
  code.replace(/[\s-]/g, '').toUpperCase()

const readAccounts = (): LocalAccount[] => {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    const parsed = raw ? (JSON.parse(raw) as LocalAccount[]) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const writeAccounts = (accounts: LocalAccount[]) => {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

const findByEmail = (accounts: LocalAccount[], email: string) =>
  accounts.find((a) => a.email === email.trim().toLowerCase())

/** 首次运行时种入演示账号，方便开箱体验（登录页有明示） */
export const DEMO_ACCOUNT = { email: 'demo@sable.app', password: 'sable1234' }

const ensureSeeded = async () => {
  const accounts = readAccounts()
  if (accounts.length > 0) return accounts
  const salt = randomHex(16)
  const recoverySalt = randomHex(16)
  const demo: LocalAccount = {
    id: randomHex(8),
    name: 'Demo',
    email: DEMO_ACCOUNT.email,
    salt,
    hash: await hashWithSalt(salt, DEMO_ACCOUNT.password),
    recoverySalt,
    recoveryHash: await hashWithSalt(recoverySalt, 'DEMO0000'),
    createdAt: Date.now(),
  }
  writeAccounts([demo])
  return [demo]
}

export type RegisterResult =
  | { ok: true; session: LocalSession; recoveryCode: string }
  | { ok: false; error: 'email-taken' }

export const registerAccount = async (
  name: string,
  email: string,
  password: string
): Promise<RegisterResult> => {
  const accounts = await ensureSeeded()
  const normalizedEmail = email.trim().toLowerCase()
  if (findByEmail(accounts, normalizedEmail)) {
    return { ok: false, error: 'email-taken' }
  }
  const salt = randomHex(16)
  const recoverySalt = randomHex(16)
  const recoveryCode = newRecoveryCode()
  const account: LocalAccount = {
    id: randomHex(8),
    name: name.trim(),
    email: normalizedEmail,
    salt,
    hash: await hashWithSalt(salt, password),
    recoverySalt,
    recoveryHash: await hashWithSalt(
      recoverySalt,
      normalizeRecoveryCode(recoveryCode)
    ),
    createdAt: Date.now(),
  }
  writeAccounts([...accounts, account])
  return { ok: true, session: startSession(account), recoveryCode }
}

export type SignInResult =
  | { ok: true; session: LocalSession }
  | { ok: false; error: 'no-account' | 'wrong-password' }

export const signInAccount = async (
  email: string,
  password: string
): Promise<SignInResult> => {
  const accounts = await ensureSeeded()
  const account = findByEmail(accounts, email)
  if (!account) return { ok: false, error: 'no-account' }
  const hash = await hashWithSalt(account.salt, password)
  if (hash !== account.hash) return { ok: false, error: 'wrong-password' }
  return { ok: true, session: startSession(account) }
}

const startSession = (account: LocalAccount): LocalSession => {
  const session: LocalSession = {
    token: randomHex(24),
    accountId: account.id,
    name: account.name,
    email: account.email,
    exp: Date.now() + SESSION_TTL,
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export const getSession = (): LocalSession | null => {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as LocalSession
    if (!session.token || session.exp < Date.now()) {
      localStorage.removeItem(SESSION_KEY)
      return null
    }
    return session
  } catch {
    return null
  }
}

export const clearSession = () => {
  localStorage.removeItem(SESSION_KEY)
}

export type ChangePasswordResult =
  | { ok: true }
  | { ok: false; error: 'no-session' | 'wrong-password' }

export const changePassword = async (
  currentPassword: string,
  newPassword: string
): Promise<ChangePasswordResult> => {
  const session = getSession()
  if (!session) return { ok: false, error: 'no-session' }
  const accounts = readAccounts()
  const account = accounts.find((a) => a.id === session.accountId)
  if (!account) return { ok: false, error: 'no-session' }
  const hash = await hashWithSalt(account.salt, currentPassword)
  if (hash !== account.hash) return { ok: false, error: 'wrong-password' }
  account.salt = randomHex(16)
  account.hash = await hashWithSalt(account.salt, newPassword)
  writeAccounts(accounts)
  return { ok: true }
}

export type ResetPasswordResult =
  | { ok: true }
  | { ok: false; error: 'no-account' | 'wrong-code' }

/** 忘记密码：邮箱 + 注册时保存的恢复码 → 设置新密码，并轮换恢复码 */
export const resetPasswordWithRecovery = async (
  email: string,
  recoveryCode: string,
  newPassword: string
): Promise<ResetPasswordResult & { newRecoveryCode?: string }> => {
  const accounts = await ensureSeeded()
  const account = findByEmail(accounts, email)
  if (!account) return { ok: false, error: 'no-account' }
  const codeHash = await hashWithSalt(
    account.recoverySalt,
    normalizeRecoveryCode(recoveryCode)
  )
  if (codeHash !== account.recoveryHash) {
    return { ok: false, error: 'wrong-code' }
  }
  account.salt = randomHex(16)
  account.hash = await hashWithSalt(account.salt, newPassword)
  const nextCode = newRecoveryCode()
  account.recoverySalt = randomHex(16)
  account.recoveryHash = await hashWithSalt(
    account.recoverySalt,
    normalizeRecoveryCode(nextCode)
  )
  writeAccounts(accounts)
  return { ok: true, newRecoveryCode: nextCode }
}
