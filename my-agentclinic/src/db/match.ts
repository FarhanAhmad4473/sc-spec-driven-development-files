import type { Ailment, Therapy } from './types.js'

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * A therapy treats an ailment when one of its phrases appears as whole words in the
 * ailment's title or description, ignoring case ("spaces" matches "tabs vs. spaces",
 * not "namespaces").
 */
export const therapyTreats = (
  therapy: Pick<Therapy, 'treats'>,
  ailment: Pick<Ailment, 'title'> & Partial<Pick<Ailment, 'description'>>,
) => {
  const text = `${ailment.title}\n${ailment.description ?? ''}`
  return therapy.treats.some((phrase) => new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'i').test(text))
}
