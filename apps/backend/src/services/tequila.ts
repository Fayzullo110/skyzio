import { z } from 'zod'

export type TequilaSearchParams = {
  from: string
  to: string
  date: string
  passengers: number
  excludeAirlines?: string[]
}

const TequilaResponseSchema = z.object({
  data: z.array(z.object({
    id: z.string(),
    flyFrom: z.string(),
    flyTo: z.string(),
    local_departure: z.string(),
    price: z.number(),
    routes: z.array(z.array(z.string())).optional(),
    duration: z.object({ total: z.number().optional() }).optional(),
    airlines: z.array(z.string()).optional()
  }))
})

export async function searchWithTequila(apiKey: string, params: TequilaSearchParams) {
  const url = new URL('https://tequila-api.kiwi.com/v2/search')
  url.searchParams.set('fly_from', params.from)
  url.searchParams.set('fly_to', params.to)
  url.searchParams.set('date_from', params.date)
  url.searchParams.set('date_to', params.date)
  url.searchParams.set('adults', String(params.passengers))
  url.searchParams.set('curr', 'USD')
  url.searchParams.set('limit', '10')
  if (params.excludeAirlines?.length) {
    url.searchParams.set('select_airlines', params.excludeAirlines.map(a => `!${a}`).join(','))
  }

  const res = await fetch(url, {
    headers: {
      'apikey': apiKey,
      'accept': 'application/json'
    }
  })
  if (!res.ok) {
    throw new Error(`Tequila API error: ${res.status}`)
  }
  const json = await res.json()
  const parsed = TequilaResponseSchema.safeParse(json)
  if (!parsed.success) {
    throw new Error('Invalid Tequila response')
  }

  return parsed.data.data.map((d) => ({
    id: d.id,
    carrier: d.airlines?.[0] ?? 'Unknown',
    price: d.price,
    currency: 'USD',
    from: d.flyFrom,
    to: d.flyTo,
    date: d.local_departure.slice(0, 10),
    durationMinutes: Math.round(((d.duration?.total ?? 0) as number) / 60)
  }))
}
