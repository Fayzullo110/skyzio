
import type { NextFunction, Request, Response } from 'express'
import { createClient } from '@supabase/supabase-js'
import { getEnv } from '../config/env.js'

export async function requireAuth(req: Request & { user?: any }, res: Response, next: NextFunction) {
  try {
    const env = getEnv()
    const authHeader = req.headers.authorization || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''
    if (!token) return res.status(401).json({ error: 'Unauthorized' })
    const supabase = createClient(env.SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
    const { data, error } = await supabase.auth.getUser(token)
    if (error || !data?.user) return res.status(401).json({ error: 'Unauthorized' })
    req.user = data.user
    next()
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error(e)
    res.status(401).json({ error: 'Unauthorized' })
  }
}
