# Tel-U Knowledge

Aplikasi portal berbagi pengetahuan, artikel, dan forum diskusi mahasiswa **Telkom University** dengan arsitektur fullstack:
- **Frontend (`frontend/`)**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query v5, dan BFF Route Handlers.
- **Backend (`backend/`)**: NestJS 12, Prisma ORM, dan PostgreSQL.

---

## Dokumentasi Tugas 12 — Testing + Optimisasi Performa (Frontend)

### 1. Kontrak Fungsi JavaScript/TypeScript Murni yang Diuji

1. **`formatDate` & `formatCounter`** — [`frontend/src/lib/formatters.ts`](frontend/src/lib/formatters.ts)
   - **`formatDate(dateString)`**:
     - *Seharusnya:* Mengubah string tanggal ISO yang valid menjadi format tanggal panjang Bahasa Indonesia (contoh: `"12 September 2026"`).
     - *Tidak seharusnya:* Tidak boleh melempar error ketika menerima `null`, `undefined`, string kosong (mengembalikan `""`), atau string non-tanggal (mengembalikan string asli).
   - **`formatCounter(count)`**:
     - *Seharusnya:* Mengubah angka statistik ribuan ($\ge 1000$) menjadi notasi ringkas berkoma dalam satuan `k` (contoh: `16200` $\rightarrow$ `"16,2k"`), dan angka $< 1000$ menjadi string angka apa adanya.
     - *Tidak seharusnya:* Tidak boleh menghasilkan `"NaNk"`; input `null`, `undefined`, atau `NaN` harus mengembalikan `"0"`.

2. **`safeNextPath`** — [`frontend/src/lib/auth/paths.ts`](frontend/src/lib/auth/paths.ts)
   - *Seharusnya:* Mengizinkan path relatif internal yang diawali satu `/` (termasuk query string, setelah di-trim).
   - *Tidak seharusnya:* Tidak boleh meloloskan URL eksternal atau pola *open-redirect* (`"https://..."`, `"//domain.com"`, `"/\\domain.com"`), serta input kosong/`null`/`undefined` — semuanya harus diarahkan ke `fallback` (`"/home"`).

3. **`filterArticlesByQuery` & `filterCommunitiesByQuery`** — [`frontend/src/lib/filters.ts`](frontend/src/lib/filters.ts)
   - *Seharusnya:* Menyaring daftar artikel berdasarkan `title` atau komunitas berdasarkan `name` secara *case-insensitive*, mengabaikan spasi berlebih pada query, dan mengembalikan seluruh salinan daftar jika query kosong.
   - *Tidak seharusnya:* Tidak boleh memutasi array sumber dan tidak boleh crash ketika query bernilai `null`/`undefined` atau tidak ditemukan kecocokan (mengembalikan `[]`).

---

### 2. Unit Testing (Vitest + Pola Arrange-Act-Assert)

Test runner **Vitest** dikonfigurasi di [`frontend/vitest.config.ts`](frontend/vitest.config.ts) dengan 3 file pengujian (total **13 test case** mencakup *happy path*, *edge case*, dan *invalid input*):
- [`frontend/src/lib/__tests__/formatters.test.ts`](frontend/src/lib/__tests__/formatters.test.ts) (6 test case)
- [`frontend/src/lib/__tests__/paths.test.ts`](frontend/src/lib/__tests__/paths.test.ts) (3 test case)
- [`frontend/src/lib/__tests__/filters.test.ts`](frontend/src/lib/__tests__/filters.test.ts) (4 test case)

Cara menjalankan unit test:

```bash
cd frontend
npm test
```

![Hasil Unit Test Vitest](docs/screenshots/01-unit-test-pass.png)

---

### 3. Audit Performa Chrome Lighthouse (Sebelum vs Sesudah Optimisasi)

Audit dijalankan pada halaman utama terautentikasi (`http://localhost:3000/home`, production build `npm run build && npm run start`).

#### Rekomendasi Teratas Sebelum Optimisasi
1. **Total Blocking Time (`330 ms`)**: Main thread terbebani hidrasi dan render seluruh daftar feed artikel sekaligus.
2. **Render-blocking requests**: Stylesheet pada critical path memblokir render awal.
3. **Legacy JavaScript (`Est savings of 14 KiB`)**: Beban script dan polyfill pada bundle client.

#### Optimisasi yang Diterapkan
1. **Optimisasi Gambar** ([`ArticleCard`](frontend/src/components/_shared/ArticleCard/index.tsx), [`DiscoverArticles`](frontend/src/components/_views/Articles/DiscoverArticles/index.tsx), [`DiscoverForums`](frontend/src/components/_views/Forums/DiscoverForums/index.tsx)):
   - Menambahkan `loading="lazy"`, `decoding="async"`, serta atribut dimensi eksplisit `width` dan `height` pada tag `<img>` agar gambar di luar viewport tidak dimuat di awal dan mencegah layout shift (CLS).
2. **Menghindari Render Ulang Berlebihan** ([`ArticleCard`](frontend/src/components/_shared/ArticleCard/index.tsx), [`HomeView`](frontend/src/components/_views/Home/index.tsx), [`DiscoverArticles`](frontend/src/components/_views/Articles/DiscoverArticles/index.tsx)):
   - Membungkus `ArticleCard` dengan `React.memo`, menstabilkan handler klik dengan `useCallback`, serta membungkus hasil filter & slice daftar dengan `useMemo`.
3. **Debouncing Input Pencarian** ([`useDebounce`](frontend/src/hooks/use-debounce.ts), [`DiscoverArticles`](frontend/src/components/_views/Articles/DiscoverArticles/index.tsx), [`DiscoverForums`](frontend/src/components/_views/Forums/DiscoverForums/index.tsx)):
   - Menunda pemrosesan filter pencarian sebesar `300 ms` sehingga fungsi filter tidak dijalankan di setiap ketikan tombol.
4. **Pagination / "Muat Lebih Banyak"** ([`HomeView`](frontend/src/components/_views/Home/index.tsx), [`DiscoverArticles`](frontend/src/components/_views/Articles/DiscoverArticles/index.tsx), [`DiscoverForums`](frontend/src/components/_views/Forums/DiscoverForums/index.tsx)):
   - Membatasi jumlah item awal yang dirender (`5` artikel di Beranda, `6` kartu di halaman Discover) dengan tombol **Muat Lebih Banyak** sehingga ukuran DOM awal dan kerja main-thread jauh lebih ringan.

#### Perbandingan Skor Performa (`/home`)

| Metrik Lighthouse | Sebelum Optimisasi | Sesudah Optimisasi | Perubahan |
|---|---:|---:|---|
| **Performance Score** | **93** | **97** | **+4 poin** |
| **Total Blocking Time (TBT)** | **330 ms** | **200 ms** | **-130 ms (-39,4%)** |
| **Speed Index** | 0,8 s | 0,7 s | -0,1 s |
| **First Contentful Paint (FCP)** | 0,6 s | 0,7 s | +0,1 s |
| **Largest Contentful Paint (LCP)** | 0,6 s | 0,7 s | +0,1 s |
| **Cumulative Layout Shift (CLS)** | 0 | 0,001 | Stabil (< 0,1) |

**Penjelasan Dampak:** Penerapan pagination (*Load More*) di halaman utama bersama `React.memo`, `useCallback`, `useMemo`, dan `loading="lazy"` pada gambar menurunkan jumlah elemen DOM serta kerja JavaScript main-thread saat initial load. Hasilnya terlihat langsung pada **Total Blocking Time** yang turun drastis dari **330 ms** (kategori sedang/oranye) menjadi **200 ms** (kategori baik/hijau) dan menaikkan skor **Performance** dari **93** menjadi **97**.

---

### 4. Lampiran Screenshot

#### Lighthouse Sebelum Optimisasi (Skor 93)
![Lighthouse Before](docs/screenshots/02-lighthouse-before.png)

#### Lighthouse Sesudah Optimisasi (Skor 97)
![Lighthouse After](docs/screenshots/03-lighthouse-after.png)

#### Tampilan Desktop
![Tampilan Desktop](docs/screenshots/04-tampilan-desktop.png)

#### Tampilan Mobile
![Tampilan Mobile](docs/screenshots/05-tampilan-mobile.png)
