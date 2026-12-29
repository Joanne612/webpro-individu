import { describe, expect, it } from "vitest";
import { formatCounter, formatDate } from "../formatters";

describe("formatDate", () => {
  it("memformat string ISO valid menjadi tanggal panjang bahasa Indonesia (happy path)", () => {
    // Arrange
    const isoDate = "2026-09-12T08:30:00.000Z";

    // Act
    const result = formatDate(isoDate);

    // Assert
    expect(result).toContain("September");
    expect(result).toContain("2026");
  });

  it("mengembalikan string kosong ketika input null, undefined, atau kosong (edge case)", () => {
    // Arrange
    const inputs: Array<string | null | undefined> = [null, undefined, ""];

    // Act
    const results = inputs.map((item) => formatDate(item));

    // Assert
    expect(results).toEqual(["", "", ""]);
  });

  it("mengembalikan string asli tanpa melempar error ketika tanggal tidak valid (invalid input)", () => {
    // Arrange
    const invalidDate = "bukan-tanggal-valid";

    // Act
    const result = formatDate(invalidDate);

    // Assert
    expect(result).toBe("bukan-tanggal-valid");
  });
});

describe("formatCounter", () => {
  it("memformat angka ribuan menjadi notasi ringkas berkoma dalam satuan k (happy path)", () => {
    // Arrange
    const rawCount = 16200;

    // Act
    const result = formatCounter(rawCount);

    // Assert
    expect(result).toBe("16,2k");
  });

  it("mengembalikan angka di bawah 1000 dan batas tepat 1000 sesuai kontrak (edge case)", () => {
    // Arrange
    const underThousand = 999;
    const exactThousand = 1000;

    // Act
    const underResult = formatCounter(underThousand);
    const exactResult = formatCounter(exactThousand);

    // Assert
    expect(underResult).toBe("999");
    expect(exactResult).toBe("1,0k");
  });

  it("mengembalikan '0' untuk nilai null, undefined, atau NaN (invalid input)", () => {
    // Arrange
    const invalidInputs: Array<number | null | undefined> = [null, undefined, Number.NaN];

    // Act
    const results = invalidInputs.map((val) => formatCounter(val));

    // Assert
    expect(results).toEqual(["0", "0", "0"]);
  });
});
