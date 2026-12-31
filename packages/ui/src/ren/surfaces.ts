/** Ren's faces. "Surface" is the ukagaka word for one drawing of a character. */
export const EXPRESSIONS = ['neutral', 'happy', 'focused', 'annoyed', 'surprised', 'proud', 'concerned', 'tired', 'deadpan'] as const
export type Expression = (typeof EXPRESSIONS)[number]

/** Expressions that have been painted. The others show the neutral face until their art exists. */
export const PAINTED: readonly Expression[] = ['neutral']
export const shownAs = (e: Expression): Expression => (PAINTED.includes(e) ? e : 'neutral')
