import type { Ailment, Therapy } from './types.js'

/** A therapy treats an ailment when one of its phrases appears in the ailment's title, ignoring case. */
export const therapyTreats = (therapy: Pick<Therapy, 'treats'>, ailment: Pick<Ailment, 'title'>) => {
  const title = ailment.title.toLowerCase()
  return therapy.treats.some((phrase) => title.includes(phrase.toLowerCase()))
}
