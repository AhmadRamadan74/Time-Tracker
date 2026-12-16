import { z } from 'zod'

export const timestamp = z.iso.datetime({ offset: true })
export const idParams = z.object({ id: z.uuid() })

export const dateRange = z.object({ from: z.iso.date().optional(), to: z.iso.date().optional() })

export const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

/** First and last row index for a Supabase .range() call. */
export const rowRange = ({ page, limit }: z.infer<typeof pagination>) =>
  [(page - 1) * limit, page * limit - 1] as const
