import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, type RenderResult } from 'vitest-browser-react'
import { userEvent, type Locator } from 'vitest/browser'
import { ForgotPasswordForm } from './forgot-password-form'

const navigateMock = vi.fn()
const resetPasswordMock = vi.hoisted(() => vi.fn())

vi.mock('@tanstack/react-router', async (orig) => {
  const actual = await orig<typeof import('@tanstack/react-router')>()
  return { ...actual, useNavigate: () => navigateMock }
})

vi.mock('@/lib/local-accounts', () => ({
  resetPasswordWithRecovery: resetPasswordMock,
}))

describe('ForgotPasswordForm', () => {
  let screen: RenderResult
  let emailInput: Locator
  let recoveryCodeInput: Locator
  let passwordInput: Locator
  let confirmPasswordInput: Locator
  let resetButton: Locator

  beforeEach(async () => {
    vi.clearAllMocks()

    screen = await render(<ForgotPasswordForm />)
    emailInput = screen.getByRole('textbox', { name: /^Email$/i })
    recoveryCodeInput = screen.getByRole('textbox', {
      name: /^Recovery Code$/i,
    })
    passwordInput = screen.getByLabelText(/^New Password$/i)
    confirmPasswordInput = screen.getByLabelText(/^Confirm New Password$/i)
    resetButton = screen.getByRole('button', { name: /^Reset Password$/i })
  })

  const fillValid = async () => {
    await userEvent.fill(emailInput, 'a@b.com')
    await userEvent.fill(recoveryCodeInput, 'ABCD-EFGH-IJ')
    await userEvent.fill(passwordInput, '1234567')
    await userEvent.fill(confirmPasswordInput, '1234567')
  }

  it('renders all fields and the reset button', async () => {
    await expect.element(emailInput).toBeInTheDocument()
    await expect.element(recoveryCodeInput).toBeInTheDocument()
    await expect.element(passwordInput).toBeInTheDocument()
    await expect.element(confirmPasswordInput).toBeInTheDocument()
    await expect.element(resetButton).toBeInTheDocument()
  })

  it('shows validation when submitting empty form', async () => {
    await userEvent.click(resetButton)
    await expect
      .element(screen.getByText(/^Please enter your email\.$/i))
      .toBeInTheDocument()
    await expect
      .element(screen.getByText(/^Please enter your recovery code\.$/i))
      .toBeInTheDocument()
  })

  it('shows the rotated recovery code, then navigates to /sign-in', async () => {
    resetPasswordMock.mockResolvedValue({
      ok: true,
      newRecoveryCode: 'WXYZ-2345-AB',
    })

    await fillValid()
    await userEvent.click(resetButton)

    await expect
      .element(screen.getByText('WXYZ-2345-AB'))
      .toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: /^I saved it$/i })
    )

    await vi.waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({ to: '/sign-in' })
    )
  })

  it('shows an error when the recovery code does not match', async () => {
    resetPasswordMock.mockResolvedValue({ ok: false, error: 'wrong-code' })

    await fillValid()
    await userEvent.click(resetButton)

    await expect
      .element(
        screen.getByText('That recovery code does not match this account.')
      )
      .toBeInTheDocument()
    expect(navigateMock).not.toHaveBeenCalled()
  })
})
