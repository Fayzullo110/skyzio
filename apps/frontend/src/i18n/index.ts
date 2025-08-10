import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

const resources = {
  en: { translation: {
    appName: 'SkyZio',
    pingBackend: 'Ping backend',
    searchFlights: 'Search flights',
    from: 'From',
    to: 'To',
    date: 'Date',
    passengers: 'Passengers',
    results: 'Results',
    count: 'count is {{count}}',
  }},
  de: { translation: {
    appName: 'SkyZio',
    pingBackend: 'Backend anpingen',
    searchFlights: 'Flüge suchen',
    from: 'Von',
    to: 'Nach',
    date: 'Datum',
    passengers: 'Passagiere',
    results: 'Ergebnisse',
    count: 'Anzahl ist {{count}}',
  }},
  uz: { translation: {
    appName: 'SkyZio',
    pingBackend: 'Backendni tekshirish',
    searchFlights: 'Reyslarni qidirish',
    from: 'Qayerdan',
    to: 'Qayerga',
    date: 'Sana',
    passengers: 'Yo‘lovchilar',
    results: 'Natijalar',
    count: 'hisob {{count}}',
  }},
  ru: { translation: {
    appName: 'SkyZio',
    pingBackend: 'Пинг бэкенда',
    searchFlights: 'Поиск рейсов',
    from: 'Откуда',
    to: 'Куда',
    date: 'Дата',
    passengers: 'Пассажиры',
    results: 'Результаты',
    count: 'счётчик {{count}}',
  }},
  uk: { translation: {
    appName: 'SkyZio',
    pingBackend: 'Перевірити бекенд',
    searchFlights: 'Пошук рейсів',
    from: 'Звідки',
    to: 'Куди',
    date: 'Дата',
    passengers: 'Пасажири',
    results: 'Результати',
    count: 'лічильник {{count}}',
  }},
  kk: { translation: {
    appName: 'SkyZio',
    pingBackend: 'Бэкендті тексеру',
    searchFlights: 'Рейстерді іздеу',
    from: 'Қайдан',
    to: 'Қайда',
    date: 'Күні',
    passengers: 'Жолаушылар',
    results: 'Нәтижелер',
    count: 'есеп {{count}}',
  }},
} as const

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    detection: {
      order: ['querystring', 'localStorage', 'navigator'],
      caches: ['localStorage'],
    }
  })

export default i18n
export type AppLocale = keyof typeof resources
