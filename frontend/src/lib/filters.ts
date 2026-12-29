/**
 * Menyaring daftar item berdasarkan kecocokan teks pada field tertentu secara case-insensitive.
 * Mengabaikan spasi di awal/akhir kata kunci dan tidak memutasi array sumber.
 *
 * @param items - Daftar item sumber yang akan disaring.
 * @param query - Kata kunci pencarian dari input pengguna.
 * @param selector - Fungsi pengambil string target dari setiap item.
 * @returns Array baru berisi item yang cocok dengan kata kunci.
 */
export function filterBySearchQuery<T>(
  items: readonly T[],
  query: string | null | undefined,
  selector: (item: T) => string | null | undefined
): T[] {
  if (!Array.isArray(items) || items.length === 0) {
    return [];
  }

  const normalizedQuery = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (!normalizedQuery) {
    return [...items];
  }

  return items.filter((item) => {
    const fieldValue = selector(item);
    return typeof fieldValue === "string" && fieldValue.toLowerCase().includes(normalizedQuery);
  });
}

/**
 * Menyaring daftar artikel berdasarkan kecocokan judul artikel.
 *
 * @param articles - Daftar artikel sumber.
 * @param query - Kata kunci judul yang dicari.
 * @returns Array artikel yang judulnya mengandung kata kunci.
 */
export function filterArticlesByQuery<T extends { title: string }>(
  articles: readonly T[],
  query: string | null | undefined
): T[] {
  return filterBySearchQuery(articles, query, (article) => article.title);
}

/**
 * Menyaring daftar komunitas/forum berdasarkan kecocokan nama komunitas.
 *
 * @param communities - Daftar komunitas sumber.
 * @param query - Kata kunci nama forum yang dicari.
 * @returns Array komunitas yang namanya mengandung kata kunci.
 */
export function filterCommunitiesByQuery<T extends { name: string }>(
  communities: readonly T[],
  query: string | null | undefined
): T[] {
  return filterBySearchQuery(communities, query, (community) => community.name);
}
