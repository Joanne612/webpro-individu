import { describe, expect, it } from "vitest";
import { filterArticlesByQuery, filterCommunitiesByQuery } from "../filters";

describe("filterArticlesByQuery", () => {
  const sampleArticles = [
    { id: "1", title: "Pengenalan Arsitektur C4 di Proyek Web" },
    { id: "2", title: "Optimisasi Performa React dengan Memoization" },
    { id: "3", title: "Panduan Prisma ORM dan PostgreSQL" },
  ];

  it("menyaring artikel secara case-insensitive dan mengabaikan spasi tepi (happy path)", () => {
    // Arrange
    const query = "  react  ";

    // Act
    const result = filterArticlesByQuery(sampleArticles, query);

    // Assert
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("2");
  });

  it("mengembalikan salinan seluruh daftar tanpa memutasi array asal saat query kosong (edge case)", () => {
    // Arrange
    const emptyQuery = "   ";

    // Act
    const result = filterArticlesByQuery(sampleArticles, emptyQuery);

    // Assert
    expect(result).toEqual(sampleArticles);
    expect(result).not.toBe(sampleArticles);
  });

  it("mengembalikan array kosong jika kata kunci tidak cocok atau query null/undefined (invalid/edge)", () => {
    // Arrange
    const missingQuery = "blockchain";

    // Act
    const noMatchResult = filterArticlesByQuery(sampleArticles, missingQuery);
    const nullQueryResult = filterArticlesByQuery(sampleArticles, null);

    // Assert
    expect(noMatchResult).toEqual([]);
    expect(nullQueryResult).toEqual(sampleArticles);
  });
});

describe("filterCommunitiesByQuery", () => {
  it("menyaring daftar forum berdasarkan nama komunitas (happy path)", () => {
    // Arrange
    const communities = [
      { id: 1, name: "Tel-U Software Engineering" },
      { id: 2, name: "Komunitas AI & Data Science" },
    ];

    // Act
    const result = filterCommunitiesByQuery(communities, "software");

    // Assert
    expect(result).toEqual([{ id: 1, name: "Tel-U Software Engineering" }]);
  });
});
