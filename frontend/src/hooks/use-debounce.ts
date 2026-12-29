"use client";

import { useEffect, useState } from "react";

/**
 * Menunda pembaruan nilai hingga pengguna berhenti mengubah input selama durasi tertentu.
 * Berguna untuk mengurangi eksekusi filter/pencarian berulang di setiap ketikan.
 *
 * @param value - Nilai reaktif yang ingin di-debounce.
 * @param delayMs - Durasi tunda dalam milidetik (default: 300 ms).
 * @returns Nilai yang baru diperbarui setelah jeda selesai.
 */
export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
