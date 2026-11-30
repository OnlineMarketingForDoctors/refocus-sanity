import { blockTypes } from './blocks'
import { documentTypes } from './documents'
import { objectTypes } from './objects'
import { sectionTypes } from './sections'

export const schemaTypes = [...documentTypes, ...objectTypes, ...blockTypes, ...sectionTypes]
export { SINGLETONS } from './documents'
