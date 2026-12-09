import { ContentSection } from '../components/content-section'
import { AccountForm } from './account-form'
import { ChangePasswordForm } from './change-password-form'

export function SettingsAccount() {
  return (
    <div className='space-y-10'>
      <ContentSection
        title='Account'
        desc='Update your account settings. Set your preferred language and
          timezone.'
      >
        <AccountForm />
      </ContentSection>
      <ContentSection
        title='Password'
        desc='Change the password of your local account.'
      >
        <ChangePasswordForm />
      </ContentSection>
    </div>
  )
}
