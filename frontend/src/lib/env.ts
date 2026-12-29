import "server-only";

function getRequiredServerEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.trim() === "") {
    throw new Error(
      `[ENV ERROR] Variabel lingkungan "${key}" wajib diatur di sisi server. Pastikan file .env telah dikonfigurasi dengan benar.`
    );
  }
  return value.trim().replace(/\/+$/, "");
}

/**
 * Konfigurasi environment variables sisi server yang tervalidasi.
 * Menjamin variabel wajib terisi dan memberikan pesan kesalahan yang jelas.
 */
export const serverEnv = {
  get API_BASE_URL(): string {
    return getRequiredServerEnv("API_BASE_URL");
  },
  get MOCK_API_BASE_URL(): string {
    const val = process.env.MOCK_API_BASE_URL?.trim();
    if (val && val !== "") {
      return val.replace(/\/+$/, "");
    }
    return getRequiredServerEnv("API_BASE_URL");
  },
  get APP_ORIGIN(): string {
    const explicit = process.env.APP_ORIGIN?.trim();
    if (explicit && explicit !== "") {
      return explicit.replace(/\/+$/, "");
    }
    const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
    if (vercelProd) {
      return `https://${vercelProd.replace(/\/+$/, "")}`;
    }
    const vercelUrl = process.env.VERCEL_URL?.trim();
    if (vercelUrl) {
      return `https://${vercelUrl.replace(/\/+$/, "")}`;
    }
    return getRequiredServerEnv("APP_ORIGIN");
  },
  /** Header IP tepercaya dari reverse proxy (misal: "x-real-ip", "cf-connecting-ip") */
  get TRUSTED_IP_HEADER(): string | undefined {
    const val = process.env.TRUSTED_IP_HEADER?.trim();
    return val && val !== "" ? val.toLowerCase() : undefined;
  },
  /** Jumlah hop proxy tepercaya pada X-Forwarded-For (dihitung dari kanan, default: 0) */
  get TRUSTED_PROXY_HOPS(): number {
    const raw = process.env.TRUSTED_PROXY_HOPS?.trim();
    if (!raw) return 0;
    const parsed = parseInt(raw, 10);
    return isNaN(parsed) || parsed < 0 ? 0 : parsed;
  },
};
