import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import express from 'express'
import type { Express } from 'express'

export function applyBaseMiddleware(app: Express) {
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }))

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
  })
  app.use(limiter)

  app.use(morgan('tiny'))
  
  // Parse JSON request bodies
  app.use(express.json())
  app.use(express.urlencoded({ extended: true }))
}
