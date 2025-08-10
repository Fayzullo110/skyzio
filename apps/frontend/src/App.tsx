import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from './components/LanguageSwitcher'
import { CurrencySwitcher } from './components/CurrencySwitcher'
import { 
  Plane, 
  Search, 
  MapPin, 
  Calendar, 
  Users, 
  DollarSign, 
  Clock, 
  X,
  AlertCircle,
  Loader2,
  Globe,
  Settings,
  Heart,
  User,
  LogOut
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import './App.css'

type SearchResult = {
  id: string
  carrier: string
  price: number
  currency: string
  from: string
  to: string
  date: string
  durationMinutes: number
}

function App() {
  const { t } = useTranslation()
  const [from, setFrom] = useState('TAS')
  const [to, setTo] = useState('DXB')
  const [date, setDate] = useState('2025-08-20')
  const [passengers, setPassengers] = useState(1)
  const [results, setResults] = useState<SearchResult[]>([])
  const [appliedExcluded, setAppliedExcluded] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [preferredCurrency, setPreferredCurrency] = useState(() => 
    localStorage.getItem('preferredCurrency') || 'USD'
  )
  const apiBase = useMemo(() => import.meta.env.VITE_API_URL ?? '', [])

  const knownAirlines = [
    { code: 'PC', name: 'Pegasus' },
    { code: 'FR', name: 'Ryanair' },
    { code: 'W6', name: 'Wizz Air' },
    { code: 'U2', name: 'easyJet' },
    { code: 'DP', name: 'Pobeda' }
  ]
  
  const [excludedAirlines, setExcludedAirlines] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('excludedAirlines') || '[]') } catch { return [] }
  })

  // Listen for currency changes
  useMemo(() => {
    const handleCurrencyChange = (event: CustomEvent) => {
      setPreferredCurrency(event.detail)
    }
    
    window.addEventListener('currencyChanged', handleCurrencyChange as EventListener)
    return () => {
      window.removeEventListener('currencyChanged', handleCurrencyChange as EventListener)
    }
  }, [])

  // Simple currency conversion (in real app, use real exchange rates)
  const convertCurrency = (amount: number, fromCurrency: string, toCurrency: string) => {
    if (fromCurrency === toCurrency) return amount
    
    // Mock exchange rates (in real app, fetch from API)
    const rates: Record<string, number> = {
      USD: 1,
      EUR: 0.85,
      UZS: 12500,
      RUB: 95,
      KZT: 450,
      UAH: 37
    }
    
    const usdAmount = amount / (rates[fromCurrency] || 1)
    return Math.round(usdAmount * (rates[toCurrency] || 1))
  }

  const getCurrencySymbol = (currencyCode: string) => {
    const symbols: Record<string, string> = {
      USD: '$',
      EUR: '€',
      UZS: 'so\'m',
      RUB: '₽',
      KZT: '₸',
      UAH: '₴'
    }
    return symbols[currencyCode] || currencyCode
  }

  function toggleAirline(code: string) {
    setExcludedAirlines(prev => {
      const set = new Set(prev)
      set.has(code) ? set.delete(code) : set.add(code)
      const arr = Array.from(set)
      localStorage.setItem('excludedAirlines', JSON.stringify(arr))
      return arr
    })
  }

  async function cancelBooking(bookingId: string) {
    if (!confirm(t('confirmCancellation'))) return;
    
    try {
      const res = await fetch((apiBase ? apiBase : '') + '/api/bookings/' + bookingId + '/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (res.ok) {
        const data = await res.json();
        alert(`${t('bookingCancelled')} ${t('refundProcessed')}, ${t('cancellationFee')}: ${data.cancellationFee * 100}%`);
      } else {
        alert(t('failedToCancelBooking'));
      }
    } catch (error) {
      alert(t('errorCancellingBooking'));
    }
  }

  async function searchFlights() {
    console.log('Searching flights...', { from, to, date, passengers, excludedAirlines })
    setIsSearching(true)
    try {
      const res = await fetch((apiBase ? apiBase : '') + '/api/search/flights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, date, passengers, excludeAirlines: excludedAirlines })
      })
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }
      
      const data = await res.json()
      console.log('Search results:', data)
      setResults(data.results ?? [])
      setAppliedExcluded(data.excludedAirlines ?? [])
    } catch (error) {
      console.error('Search failed:', error)
      alert(t('searchFailed') + ': ' + error)
    } finally {
      setIsSearching(false)
    }
  }

  async function pingHealth() {
    setIsLoading(true)
    try {
      const res = await fetch((apiBase ? apiBase : '') + '/health')
      const data = await res.json()
      alert(`${t('backendStatus')}: ${apiBase || 'proxy'}\n${t('status')}: ${data.status === 'ok' ? t('statusOK') : t('statusDOWN')}`)
    } catch (error) {
      alert(t('backendConnectionFailed') + ': ' + error)
    } finally {
      setIsLoading(false)
    }
  }

  // Simple auth functions (without Supabase for now)
  function handleLogin() {
    if (email && password) {
      setUser({ email })
      alert(t('loginSuccessful'))
    } else {
      alert(t('pleaseEnterCredentials'))
    }
  }

  function handleRegister() {
    if (email && password) {
      setUser({ email })
      alert(t('registrationSuccessful'))
    } else {
      alert(t('pleaseEnterCredentials'))
    }
  }

  function handleGoogle() {
    setUser({ email: 'demo@google.com' })
    alert(t('googleLoginSuccessful'))
  }

  function handleLogout() {
    setUser(null)
    setEmail('')
    setPassword('')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <Plane className="h-8 w-8 text-blue-600" />
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  {t('appName')}
                </h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <LanguageSwitcher />
              <CurrencySwitcher />
              <button 
                onClick={() => setExcludedAirlines(['PC','FR','W6','U2','DP'])}
                className="flex items-center space-x-2 px-4 py-2 bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors"
              >
                <AlertCircle className="h-4 w-4" />
                <span>{t('excludeLowCost')}</span>
              </button>
              
              {/* Auth Section */}
              <div className="flex items-center space-x-2">
                {user ? (
                  <>
                    <span className="text-sm text-gray-600 flex items-center">
                      <User className="h-4 w-4 mr-1" />
                      {user.email}
                    </span>
                    <button 
                      onClick={handleLogout}
                      className="flex items-center space-x-1 px-3 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                    >
                      <LogOut className="h-3 w-3" />
                      <span>{t('logout')}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <input 
                      placeholder={t('email')} 
                      value={email} 
                      onChange={(e) => setEmail(e.target.value)}
                      className="px-3 py-1 border border-gray-300 rounded text-sm"
                    />
                    <input 
                      placeholder={t('password')} 
                      type="password" 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)}
                      className="px-3 py-1 border border-gray-300 rounded text-sm"
                    />
                    <button 
                      onClick={handleLogin}
                      className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm"
                    >
                      {t('login')}
                    </button>
                    <button 
                      onClick={handleRegister}
                      className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-sm"
                    >
                      {t('register')}
                    </button>
                    <button 
                      onClick={handleGoogle}
                      className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors text-sm"
                    >
                      {t('google')}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            {t('heroTitle')}
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {t('heroSubtitle')}
          </p>
        </motion.div>

        {/* Search Form */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl shadow-xl p-8 mb-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 items-end">
            {/* From */}
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MapPin className="h-4 w-4 inline mr-1" />
                {t('from')}
              </label>
              <input 
                placeholder="TAS" 
                value={from} 
                onChange={(e) => setFrom(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* To */}
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MapPin className="h-4 w-4 inline mr-1" />
                {t('to')}
              </label>
              <input 
                placeholder="DXB" 
                value={to} 
                onChange={(e) => setTo(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Date */}
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Calendar className="h-4 w-4 inline mr-1" />
                {t('date')}
              </label>
              <input 
                type="date" 
                value={date} 
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Passengers */}
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Users className="h-4 w-4 inline mr-1" />
                {t('passengers')}
              </label>
              <input 
                type="number" 
                min={1} 
                max={9} 
                value={passengers} 
                onChange={(e) => setPassengers(parseInt(e.target.value || '1'))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Search Button */}
            <div className="relative">
              <button 
                onClick={searchFlights}
                disabled={isSearching}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isSearching ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>{t('searching')}</span>
                  </>
                ) : (
                  <>
                    <Search className="h-5 w-5" />
                    <span>{t('searchFlights')}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Airline Exclusions */}
          <div className="mt-8 pt-8 border-t border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Settings className="h-5 w-5 mr-2" />
              {t('excludeAirlines')}
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {knownAirlines.map(a => (
                <label key={a.code} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors">
                  <input 
                    type="checkbox" 
                    checked={excludedAirlines.includes(a.code)} 
                    onChange={() => toggleAirline(a.code)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="text-sm font-medium text-gray-700">{a.name}</span>
                  <span className="text-xs text-gray-500">({a.code})</span>
                </label>
              ))}
            </div>
            
            <div className="mt-4">
              <div className="text-sm text-gray-600 mb-2">
                <strong>{t('appliedExclusions')}:</strong> {appliedExcluded.join(", ") || t('none')}
              </div>
              <input 
                placeholder={t('addCustomCodes')} 
                onKeyDown={(e) => { 
                  if (e.key === "Enter") { 
                    const v = (e.target as HTMLInputElement).value; 
                    const codes = v.split(",").map(s=>s.trim().toUpperCase()).filter(Boolean); 
                    if (codes.length) { 
                      setExcludedAirlines(prev => { 
                        const set = new Set(prev.concat(codes)); 
                        const arr = Array.from(set); 
                        localStorage.setItem("excludedAirlines", JSON.stringify(arr)); 
                        return arr; 
                      }); 
                      (e.target as HTMLInputElement).value = ""; 
                    } 
                  } 
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <small className="text-gray-500 mt-1 block">{t('codesSavedLocally')}</small>
            </div>
          </div>
        </motion.div>

        {/* Results */}
        <AnimatePresence>
          {!!results.length && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white rounded-2xl shadow-xl p-8"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-gray-900 flex items-center">
                  <Plane className="h-6 w-6 mr-2 text-blue-600" />
                  {t('results')} ({results.length})
                </h3>
                <button 
                  onClick={pingHealth}
                  disabled={isLoading}
                  className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Globe className="h-4 w-4" />
                  )}
                  <span>{t('pingBackend')}</span>
                </button>
              </div>

              <div className="space-y-4">
                {results.map((r, index) => (
                  <motion.div
                    key={r.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-shadow"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="bg-blue-100 p-3 rounded-full">
                          <Plane className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-lg">{r.carrier}</span>
                            <span className="text-gray-500">•</span>
                            <span className="text-gray-600">{r.id}</span>
                          </div>
                          <div className="text-sm text-gray-500 mt-1">
                            {r.from} → {r.to} • {r.date}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-6">
                        <div className="text-right">
                          <div className="flex items-center space-x-1">
                            <DollarSign className="h-4 w-4 text-green-600" />
                            <span className="text-2xl font-bold text-green-600">
                              {convertCurrency(r.price, r.currency, preferredCurrency)}
                            </span>
                            <span className="text-gray-500">{getCurrencySymbol(preferredCurrency)}</span>
                          </div>
                          <div className="flex items-center space-x-1 text-sm text-gray-500">
                            <Clock className="h-3 w-3" />
                            <span>{r.durationMinutes}m</span>
                          </div>
                        </div>
                        
                        <div className="flex space-x-2">
                          <button className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                            <Heart className="h-5 w-5" />
                          </button>
                          <button 
                            onClick={() => cancelBooking(r.id)}
                            className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors flex items-center space-x-1"
                          >
                            <X className="h-4 w-4" />
                            <span>{t('cancel')}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading State */}
        <AnimatePresence>
          {isSearching && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
            >
              <div className="bg-white rounded-2xl p-8 text-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="mx-auto mb-4"
                >
                  <Plane className="h-16 w-16 text-blue-600" />
                </motion.div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {t('searchingForFlights')}
                </h3>
                <p className="text-gray-600">
                  {t('findingDeals')}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}

export default App
