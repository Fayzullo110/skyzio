import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import dotenv from 'dotenv'
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { createClient } from '@supabase/supabase-js'
import { getEnv } from './config/env.js'
import { applyBaseMiddleware } from './middleware/base.js'
import { notFound, errorHandler } from './middleware/errors.js'
import { requireAuth } from './middleware/auth.js'

dotenv.config()

const app = express()
const env = getEnv()

// Apply base middleware
applyBaseMiddleware(app)

// CORS configuration
app.use(cors({
  origin: env.CORS_ORIGIN,
  credentials: true
}))

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Flight search with airline exclusions
app.post('/api/search/flights', async (req, res) => {
  try {
    const SearchSchema = z.object({
      from: z.string().length(3),
      to: z.string().length(3),
      date: z.string(),
      passengers: z.number().int().min(1).max(9),
      excludeAirlines: z.array(z.string()).optional()
    })

    const parse = SearchSchema.safeParse(req.body)
    if (!parse.success) {
      return res.status(400).json({ error: 'Invalid search payload', details: parse.error.flatten() })
    }

    const { from, to, date, passengers, excludeAirlines = [] } = parse.data
    
    // Merge with default excluded airlines
    const allExcludedAirlines = [...new Set([...excludeAirlines, ...env.DEFAULT_EXCLUDED_AIRLINES])]
    
    let results: any[] = []
    let source = ''

    // Try Tequila API first
    if (env.TEQUILA_API_KEY) {
      try {
        const tequilaResults = await searchWithTequila(from, to, date, passengers, allExcludedAirlines)
        if (tequilaResults.length > 0) {
          results = tequilaResults
          source = 'tequila'
        }
      } catch (e) {
        console.error('Tequila search failed:', e)
      }
    }

    // Fallback to Amadeus if Tequila fails or returns no results
    if (results.length === 0 && env.AMADEUS_API_KEY && env.AMADEUS_API_SECRET) {
      try {
        const amadeusResults = await searchWithAmadeus(from, to, date, passengers, allExcludedAirlines)
        if (amadeusResults.length > 0) {
          results = amadeusResults
          source = 'amadeus'
        }
      } catch (e) {
        console.error('Amadeus search failed:', e)
      }
    }

    // Final fallback to mock data
    if (results.length === 0) {
      results = generateMockFlights(from, to, date, passengers, allExcludedAirlines)
      source = 'mock'
    }

    res.json({
      results,
      source,
      excludedAirlines: allExcludedAirlines,
      total: results.length
    })

  } catch (error) {
    console.error('Flight search error:', error)
    res.status(500).json({ error: 'Search failed' })
  }
})

// Create booking
app.post('/api/bookings', requireAuth as any, async (req: any, res) => {
  try {
    const BookingSchema = z.object({
      from: z.string(),
      to: z.string(),
      date: z.string(),
      passengers: z.number(),
      price: z.number(),
      currency: z.string(),
      carrier: z.string(),
      flightId: z.string(),
      status: z.enum(['confirmed', 'cancelled', 'refunded']).default('confirmed'),
      stripePaymentIntentId: z.string().optional(),
      cancelledAt: z.string().optional(),
      refundInfo: z.any().optional()
    })

    const parse = BookingSchema.safeParse(req.body)
    if (!parse.success) {
      return res.status(400).json({ error: 'Invalid booking payload', details: parse.error.flatten() })
    }

    if (!req.user?.id) return res.status(401).json({ error: 'User not authenticated' })

    const bookingId = `bk_${nanoid(10)}`
    const confirmation = `CONF-${nanoid(8).toUpperCase()}`

    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)

    try {
      const { error } = await supabase.from('bookings').insert({
        bookingId,
        userId: req.user.id!,
        payload: parse.data,
        confirmation
      })

      if (error) throw error

      res.status(201).json({
        bookingId,
        confirmation,
        message: 'Booking created successfully'
      })

    } catch (e) {
      console.error('Failed to persist booking', e)
      res.status(500).json({ error: 'Failed to create booking' })
    }

  } catch (error) {
    console.error('Booking creation error:', error)
    res.status(500).json({ error: 'Booking failed' })
  }
})

// Get booking by ID
app.get('/api/bookings/:id', requireAuth as any, async (req: any, res) => {
  try {
    if (!req.user?.id) return res.status(401).json({ error: 'User not authenticated' })

    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('bookingId', req.params.id)
      .eq('userId', req.user.id!)
      .maybeSingle()

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch booking' })
    }

    if (!data) {
      return res.status(404).json({ error: 'Booking not found' })
    }

    res.json(data)

  } catch (error) {
    console.error('Fetch booking error:', error)
    res.status(500).json({ error: 'Failed to fetch booking' })
  }
})

// List user bookings
app.get('/api/bookings', requireAuth as any, async (req: any, res) => {
  try {
    if (!req.user?.id) return res.status(401).json({ error: 'User not authenticated' })

    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
    let query = supabase
      .from('bookings')
      .select('*')
      .eq('userId', req.user.id!)
      .order('created_at', { ascending: false })
      .limit(50)

    const { data, error } = await query

    if (error) {
      return res.status(500).json({ error: 'Failed to list bookings' })
    }

    res.json({ bookings: data || [], total: data?.length || 0 })

  } catch (error) {
    console.error('List bookings error:', error)
    res.status(500).json({ error: 'Failed to list bookings' })
  }
})

// Payments: create payment intent
app.post('/api/payments/intent', async (req, res) => {
  try {
    const env = getEnv()
    if (!env.STRIPE_SECRET_KEY) return res.status(501).json({ error: 'Payments not configured' })

    const PaymentIntentSchema = z.object({
      amount: z.number().int().min(100),
      currency: z.string().length(3),
      description: z.string()
    })

    const parse = PaymentIntentSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: 'Invalid payload', details: parse.error.flatten() })

    const stripe = new (await import('stripe')).default(env.STRIPE_SECRET_KEY)
    const paymentIntent = await stripe.paymentIntents.create({
      amount: parse.data.amount,
      currency: parse.data.currency,
      description: parse.data.description
    })

    res.status(201).json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    })

  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to create payment intent' })
  }
})

// Payments: refund by payment intent or charge id
app.post('/api/refunds', async (req, res) => {
  try {
    const env = getEnv()
    if (!env.STRIPE_SECRET_KEY) return res.status(501).json({ error: 'Payments not configured' })

    const RefundSchema = z.object({
      paymentIntentId: z.string().optional(),
      chargeId: z.string().optional(),
      amount: z.number().int().optional()
    })

    const parse = RefundSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: 'Invalid payload', details: parse.error.flatten() })

    const stripe = new (await import('stripe')).default(env.STRIPE_SECRET_KEY)
    try {
      const refund = await stripe.refunds.create({
        payment_intent: parse.data.paymentIntentId,
        charge: parse.data.chargeId,
        amount: parse.data.amount,
      })
      res.status(201).json({ refundId: refund.id, status: refund.status })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Failed to create refund' })
    }
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to create refund' })
  }
})

// Cancellation: cancel booking and process refund
app.post('/api/bookings/:id/cancel', requireAuth as any, async (req: any, res) => {
  try {
    const env = getEnv()
    if (!env.STRIPE_SECRET_KEY) {
      return res.status(501).json({ error: 'Stripe not configured' })
    }

    const { id } = req.params
    if (!req.user?.id) return res.status(401).json({ error: 'User not authenticated' })

    // Get booking details
    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
    const { data: booking, error: fetchError } = await supabase
      .from('bookings')
      .select('*')
      .eq('bookingId', id)
      .eq('userId', req.user.id)
      .single()

    if (fetchError || !booking) {
      return res.status(404).json({ error: 'Booking not found' })
    }

    // Check if already cancelled
    if (booking.payload?.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking already cancelled' })
    }

    // Process refund if payment exists
    let refundResult = null
    if (booking.payload?.stripePaymentIntentId) {
      try {
        const stripe = new (await import('stripe')).default(env.STRIPE_SECRET_KEY)
        const refund = await stripe.refunds.create({
          payment_intent: booking.payload.stripePaymentIntentId,
          reason: 'requested_by_customer'
        })
        refundResult = { refundId: refund.id, status: refund.status }
      } catch (refundError) {
        console.error('Refund failed:', refundError)
        // Continue with cancellation even if refund fails
      }
    }

    // Update booking status
    const updatedPayload = {
      ...booking.payload,
      status: 'cancelled',
      cancelledAt: new Date().toISOString(),
      refundInfo: refundResult
    }

    const { error: updateError } = await supabase
      .from('bookings')
      .update({ payload: updatedPayload })
      .eq('bookingId', id)
      .eq('userId', req.user.id)

    if (updateError) {
      return res.status(500).json({ error: 'Failed to cancel booking' })
    }

    res.json({
      message: 'Booking cancelled successfully',
      refund: refundResult,
      cancellationFee: calculateCancellationFee(booking.created_at)
    })

  } catch (error) {
    console.error('Cancellation error:', error)
    res.status(500).json({ error: 'Failed to cancel booking' })
  }
})

// User preferences
app.get('/api/preferences/:userId', requireAuth as any, async (req: any, res) => {
  try {
    if (!req.user?.id || req.user.id !== req.params.userId) {
      return res.status(403).json({ error: 'Access denied' })
    }

    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('userId', req.params.userId)
      .maybeSingle()

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch preferences' })
    }

    res.json({
      excludedAirlines: data?.excludedAirlines || []
    })

  } catch (error) {
    console.error('Fetch preferences error:', error)
    res.status(500).json({ error: 'Failed to fetch preferences' })
  }
})

app.put('/api/preferences/:userId', requireAuth as any, async (req: any, res) => {
  try {
    if (!req.user?.id || req.user.id !== req.params.userId) {
      return res.status(403).json({ error: 'Access denied' })
    }

    const PreferencesSchema = z.object({
      excludedAirlines: z.array(z.string())
    })

    const parse = PreferencesSchema.safeParse(req.body)
    if (!parse.success) {
      return res.status(400).json({ error: 'Invalid preferences payload', details: parse.error.flatten() })
    }

    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
    const { error } = await supabase
      .from('user_preferences')
      .upsert({
        userId: req.params.userId,
        excludedAirlines: parse.data.excludedAirlines
      })

    if (error) {
      return res.status(500).json({ error: 'Failed to update preferences' })
    }

    res.json({ message: 'Preferences updated successfully' })

  } catch (error) {
    console.error('Update preferences error:', error)
    res.status(500).json({ error: 'Failed to update preferences' })
  }
})

// Delete user account
app.delete('/api/account', requireAuth as any, async (req: any, res) => {
  try {
    if (!req.user?.id) return res.status(401).json({ error: 'User not authenticated' })

    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)

    // Delete user data: preferences and bookings
    await supabase.from('user_preferences').delete().eq('userId', req.user.id)
    await supabase.from('bookings').delete().eq('userId', req.user.id)

    // Delete user account via Supabase Admin API
    const { error: deleteError } = await supabase.auth.admin.deleteUser(req.user.id)

    if (deleteError) {
      console.error('Failed to delete user:', deleteError)
      return res.status(500).json({ error: 'Failed to delete account' })
    }

    res.json({ message: 'Account deleted successfully' })

  } catch (error) {
    console.error('Delete account error:', error)
    res.status(500).json({ error: 'Failed to delete account' })
  }
})

// Mock flight data generator
function generateMockFlights(from: string, to: string, date: string, passengers: number, excludeAirlines: string[]) {
  const airlines = ['TK', 'SU', 'UZ', 'HY', 'KC', 'QR', 'EK', 'LH', 'AF', 'BA']
  const filteredAirlines = airlines.filter(airline => !excludeAirlines.includes(airline))
  
  return filteredAirlines.slice(0, 5).map((carrier, index) => ({
    id: `FL-${nanoid(6)}`,
    from,
    to,
    date,
    passengers,
    price: Math.floor(Math.random() * 500) + 200,
    currency: 'USD',
    carrier,
    durationMinutes: Math.floor(Math.random() * 300) + 120
  }))
}

// Calculate cancellation fee based on time before departure
function calculateCancellationFee(createdAt: string): number {
  const now = new Date()
  const created = new Date(createdAt)
  const hoursSinceCreation = (now.getTime() - created.getTime()) / (1000 * 60 * 60)

  // Free cancellation within 24 hours
  if (hoursSinceCreation <= 24) return 0

  // 10% fee after 24 hours, 25% after 48 hours, 50% after 72 hours
  if (hoursSinceCreation <= 48) return 0.10
  if (hoursSinceCreation <= 72) return 0.25
  return 0.50
}

// External API integrations
async function searchWithTequila(from: string, to: string, date: string, passengers: number, excludeAirlines: string[]) {
  // Implementation would go here
  return []
}

async function searchWithAmadeus(from: string, to: string, date: string, passengers: number, excludeAirlines: string[]) {
  // Implementation would go here
  return []
}

// Error handling middleware
app.use(notFound)
app.use(errorHandler)

// Start server if this file is run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = env.PORT || 8080
  app.listen(port, () => {
    console.log(`🚀 SkyZio Backend running on port ${port}`)
    console.log(`📊 Health check: http://localhost:${port}/health`)
  })
}

export default app
