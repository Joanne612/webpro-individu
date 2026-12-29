import { describe, expect, it } from "vitest";
import { safeNextPath } from "../auth/paths";

describe("safeNextPath", () => {
  it("mengizinkan path relatif internal beserta query string setelah di-trim (happy path)", () => {
    // Arrange
    const inputPath = "  /discover-articles?topic=ai  ";

    // Act
    const result = safeNextPath(inputPath);

    // Assert
    expect(result).toBe("/discover-articles?topic=ai");
  });

  it("mengembalikan fallback default '/home' ketika input kosong, null, atau undefined (edge case)", () => {
    // Arrange
    const emptyInputs: Array<string | null | undefined> = ["", "   ", null, undefined];

    // Act
    const results = emptyInputs.map((item) => safeNextPath(item));

    // Assert
    expect(results).toEqual(["/home", "/home", "/home", "/home"]);
  });

  it("menolak URL eksternal dan pola open-redirect dengan mengembalikan fallback (invalid input)", () => {
    // Arrange
    const maliciousInputs = [
      "https://evil.example.com/phish",
      "//evil.example.com",
      "/\\evil.example.com",
      "login",
    ];

    // Act
    const results = maliciousInputs.map((item) => safeNextPath(item, "/dashboard"));

    // Assert
    expect(results).toEqual(["/dashboard", "/dashboard", "/dashboard", "/dashboard"]);
  });
});
