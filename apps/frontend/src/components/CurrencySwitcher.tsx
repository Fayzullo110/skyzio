import { useTranslation } from 'react-i18next'
import { DollarSign } from 'lucide-react'

const currencies = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'UZS', symbol: 'so\'m', name: 'Uzbekistani Som' },
  { code: 'RUB', symbol: '₽', name: 'Russian Ruble' },
  { code: 'KZT', symbol: '₸', name: 'Kazakhstani Tenge' },
  { code: 'UAH', symbol: '₴', name: 'Ukrainian Hryvnia' },
]

export function CurrencySwitcher() {
  const { t } = useTranslation()
  const currentCurrency = localStorage.getItem('preferredCurrency') || 'USD'
  
  const handleCurrencyChange = (currencyCode: string) => {
    localStorage.setItem('preferredCurrency', currencyCode)
    // Force re-render by dispatching a custom event
    window.dispatchEvent(new CustomEvent('currencyChanged', { detail: currencyCode }))
  }

  return (
    <div className="flex items-center space-x-2">
      <DollarSign className="h-4 w-4 text-gray-600" />
      <select
        value={currentCurrency}
        onChange={(e) => handleCurrencyChange(e.target.value)}
        className="px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        aria-label="Currency selector"
      >
        {currencies.map(({ code, symbol, name }) => (
          <option key={code} value={code}>
            {symbol} {code} - {name}
          </option>
        ))}
      </select>
    </div>
  )
}
