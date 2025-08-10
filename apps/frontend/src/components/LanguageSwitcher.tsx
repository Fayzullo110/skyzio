import { useTranslation } from 'react-i18next'

const languages: { code: string; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'uz', label: 'Oʻzbekcha' },
  { code: 'ru', label: 'Русский' },
  { code: 'uk', label: 'Українська' },
  { code: 'kk', label: 'Қазақша' },
]

export function LanguageSwitcher() {
  const { i18n } = useTranslation()
  const current = i18n.resolvedLanguage || i18n.language || 'en'
  return (
    <select
      value={current}
      onChange={(e) => i18n.changeLanguage(e.target.value)}
      style={{ padding: 6 }}
      aria-label="Language selector"
    >
      {languages.map(({ code, label }) => (
        <option key={code} value={code}>{label}</option>
      ))}
    </select>
  )
}
