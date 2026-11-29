// Embedded builds (opening, phone) read the vector payload shared by the main V1.99 host
// instead of duplicating the 472 KB gzip string in each child bundle.
export const AMAMI_VECTOR_DATA_GZIP: string =
  (globalThis as typeof globalThis & { __AMAMI_VECTOR_DATA_GZIP__?: string }).__AMAMI_VECTOR_DATA_GZIP__ ?? '';
