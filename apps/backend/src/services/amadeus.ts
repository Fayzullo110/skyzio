import { z } from 'zod'

const TokenSchema = z.object({
  access_token: z.string(),
  token_type: z.string(),
  expires_in: z.number()
})

const FlightOfferSchema = z.object({
  data: z.array(z.object({
    id: z.string(),
    itineraries: z.array(z.object({
      duration: z.string(),
      segments: z.array(z.object({
        departure: z.object({ iataCode: z.string(), at: z.string() }),
        arrival: z.object({ iataCode: z.string(), at: z.string() }),
        carrierCode: z.string().optional()
      }))
    })),
    price: z.object({ total: z.string(), currency: z.string() })
  }))
})

let cachedToken: { token: string; expiresAt: number } | null = null

async function getToken(apiKey: string, apiSecret: string) {
  const now = Date.now()
  if (cachedToken && cachedToken.expiresAt - 60_000 > now) return cachedToken.token
  const body = new URLSearchParams({ grant_type: 'client_credentials', client_id: apiKey, client_secret: apiSecret })
  const res = await fetch('https://test.api.amadeus.com/v1/security/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  })
  if (!res.ok) throw new Error('Amadeus token error')
  const json = await res.json()
  const parsed = TokenSchema.parse(json)
  const token = parsed.access_token
  cachedToken = { token, expiresAt: now + parsed.expires_in * 1000 }
  return token
}

export async function searchWithAmadeus(apiKey: string, apiSecret: string, params: { from: string; to: string; date: string; passengers: number; excludeAirlines?: string[] }) {
  const token = await getToken(apiKey, apiSecret)

  const excluded = new Set(params.excludeAirlines?.map(a => a.toUpperCase()) ?? [])

  const url = new URL('https://test.api.amadeus.com/v2/shopping/flight-offers')
  url.searchParams.set('originLocationCode', params.from)
  url.searchParams.set('destinationLocationCode', params.to)
  url.searchParams.set('departureDate', params.date)
  url.searchParams.set('adults', String(params.passengers))
  url.searchParams.set('currencyCode', 'USD')
  url.searchParams.set('max', '10')

  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`Amadeus search error: ${res.status}`)
  const json = await res.json()
  const parsed = FlightOfferSchema.safeParse(json)
  if (!parsed.success) throw new Error('Invalid Amadeus response')

  return parsed.data.data
    .filter((d) => {
      const seg = d.itineraries[0]?.segments[0];
      const code = (seg?.carrierCode || '').toUpperCase();
      return !excluded.has(code);
    })
    .map((d) => {
    const seg = d.itineraries[0]?.segments[0]
    const durationISO = d.itineraries[0]?.duration || 'PT0M'
    const match = /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(durationISO)
    const hours = match?.[1] ? parseInt(match[1]) : 0
    const mins = match?.[2] ? parseInt(match[2]) : 0
    return {
      id: d.id,
      carrier: seg?.carrierCode || 'Unknown',
      price: Number(d.price.total),
      currency: d.price.currency,
      from: seg?.departure.iataCode || params.from,
      to: seg?.arrival.iataCode || params.to,
      date: seg?.departure.at?.slice(0,10) || params.date,
      durationMinutes: hours * 60 + mins
    }
  })
}
