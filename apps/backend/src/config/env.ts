import { z } from 'zod'

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.string().optional(),
  CORS_ORIGIN: z.string().optional(),
  TEQUILA_API_KEY: z.string().optional(),
  AMADEUS_API_KEY: z.string().optional(),
  AMADEUS_API_SECRET: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  DEFAULT_EXCLUDED_AIRLINES: z.string().optional().transform(val => val ? val.split(',').map(s => s.trim()) : []),
  SUPABASE_URL: z.string(),
  SUPABASE_SERVICE_ROLE_KEY: z.string(),
  SUPABASE_ANON_KEY: z.string(),
})

type Env = z.infer<typeof EnvSchema> & {
  DEFAULT_EXCLUDED_AIRLINES: string[]
}

export function getEnv(): Env {
  const parsed = EnvSchema.safeParse(process.env)
  if (!parsed.success) {
    throw new Error(`Invalid environment variables: ${parsed.error.message}`)
  }
  return parsed.data
}
