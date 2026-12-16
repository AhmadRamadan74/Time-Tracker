import { z } from 'zod'

const envSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SECRET_KEY: z.string().min(1),
  PORT: z.coerce.number().int().default(3000),
  CORS_ORIGINS: z.string().default('').transform((value) => value.split(',').map((o) => o.trim()).filter(Boolean)),
  PASSWORD_RESET_URL: z.url(),
})

const parsed = envSchema.safeParse(process.env)
if (!parsed.success) {
  throw new Error(`Invalid environment, check your .env file:\n${z.prettifyError(parsed.error)}`)
}

export const config = parsed.data

// Keep in sync with public.app_timezone() in the database migration.
export const APP_TIMEZONE = 'Africa/Cairo'

/** Calendar date (YYYY-MM-DD) of a moment in the company timezone. */
export const localDate = (moment: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE }).format(moment)
