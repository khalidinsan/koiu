# KOIU Coffee — Copilot Instructions

## Project Overview

KOIU Coffee adalah aplikasi pemesanan kopi dengan dua bagian:
- **Publik**: Pelanggan melihat menu, memilih produk, dan memesan via WhatsApp.
- **Admin**: Panel manajemen order, produk, bahan baku, resep, laporan, dan konfigurasi toko.

Referensi analisis fungsi lengkap: `ANALISIS_FUNGSI.md`
Todo list development: `CHECKLIST.md` — **update setiap selesai mengimplementasikan fitur**

---

## Tech Stack

- **Framework**: Next.js (latest) — App Router, TypeScript, Server Components
- **Database & Auth**: Supabase (PostgreSQL + Row Level Security)
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React
- **State Management**: Zustand (cart state publik, UI state admin)
- **AI Parsing**: OpenAI API (GPT-4o mini) — parsing teks order natural language
- **Admin Auth**: Cookie-based session (`admin_session`, httpOnly, SameSite=strict)

---

## Konvensi & Prinsip

### Struktur File
```
/
├── app/
│   ├── (public)/
│   │   ├── page.tsx           # Menu utama (/)
│   │   └── checkout/page.tsx
│   ├── admin/
│   │   ├── layout.tsx         # Admin layout + sidebar
│   │   ├── login/page.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── orders/page.tsx
│   │   ├── products/page.tsx
│   │   ├── recipes/[variantId]/page.tsx
│   │   ├── ingredients/page.tsx
│   │   ├── reports/page.tsx
│   │   ├── config/page.tsx
│   │   └── profile/page.tsx
│   └── api/
│       ├── coffees/route.ts
│       ├── orders/route.ts
│       └── admin/             # Semua endpoint dilindungi verifyAdminSession()
│           ├── login/route.ts
│           ├── logout/route.ts
│           ├── init/route.ts
│           ├── analytics/route.ts
│           ├── orders/route.ts
│           ├── orders/parse/route.ts
│           ├── products/route.ts
│           ├── stock/route.ts
│           ├── variants/[variantId]/route.ts
│           ├── ingredients/route.ts
│           ├── recipes/[variantId]/route.ts
│           ├── config/route.ts
│           └── profile/route.ts
├── components/
│   ├── ui/                    # Reusable: Modal, Badge, Spinner, etc.
│   ├── admin/
│   │   ├── orders/            # Semua komponen halaman orders
│   │   │   ├── OrdersTable.tsx
│   │   │   ├── StatusBadge.tsx
│   │   │   ├── OrderDetailModal.tsx
│   │   │   ├── OrderStatusModal.tsx
│   │   │   ├── OrderFormModal.tsx
│   │   │   ├── ReceiptModal.tsx
│   │   │   ├── RecipeModal.tsx
│   │   │   └── AIParseModal.tsx
│   │   ├── products/          # Semua komponen halaman products
│   │   │   ├── ProductsTable.tsx
│   │   │   ├── ProductFormModal.tsx
│   │   │   └── DeleteProductModal.tsx
│   │   ├── ingredients/       # Komponen ingredients
│   │   ├── recipes/           # Komponen recipes
│   │   └── shared/            # Komponen admin yang reusable lintas halaman
│   └── public/                # Komponen halaman publik
├── lib/
│   ├── supabase-server.ts
│   ├── supabase.ts
│   ├── auth.ts
│   └── utils.ts
├── stores/
│   ├── useCartStore.ts
│   └── useAdminStore.ts
└── types/
    └── index.ts
```

### Aturan Modularisasi Komponen (WAJIB)

**Setiap halaman admin yang punya modal atau tabel kompleks HARUS dipecah menjadi komponen terpisah.**

- `page.tsx` hanya berisi: state top-level, data fetching, dan komposisi komponen — **maksimal ~100 baris**
- Modal → komponen terpisah di `components/admin/{feature}/`
- Tabel → komponen terpisah
- Badge, label, status → komponen kecil yang reusable

**Contoh struktur orders page:**
```
app/admin/orders/page.tsx          ← ~80 baris: state, fetch, layout, compose komponen
components/admin/orders/
  OrdersTable.tsx                  ← tabel + baris + aksi tombol
  StatusBadge.tsx                  ← badge status berwarna
  OrderDetailModal.tsx             ← modal detail order
  OrderStatusModal.tsx             ← modal update status
  OrderFormModal.tsx               ← modal create/edit order (form dinamis)
  ReceiptModal.tsx                 ← modal cetak struk + ekspor PNG/PDF
  RecipeModal.tsx                  ← modal lihat resep item
  AIParseModal.tsx                 ← modal AI parse teks order
```

**Jangan tulis semua dalam satu file** — halaman besar menjadi sulit di-maintain dan lambat ditulis.

### Next.js Patterns
- Gunakan **Server Components** by default
- Tambahkan `'use client'` hanya jika butuh state, event handlers, atau browser APIs
- Gunakan `cookies()` dari `next/headers` untuk membaca session di server
- Gunakan `revalidatePath()` atau client-side fetch untuk refresh data setelah mutasi
- API routes menggunakan `route.ts` dalam `app/api/`

### Zustand
- Store files di `src/stores/`
- `useCartStore.ts` — state keranjang publik dengan `persist` middleware ke `localStorage` (key: `coffee-cart`)
- `useAdminStore.ts` — UI state admin (filter orders, pagination, modal terbuka) — opsional, hanya jika state kompleks
- Gunakan `immer` middleware jika ada nested state update yang kompleks
- Jangan simpan data server (produk, orders dari DB) di Zustand — gunakan local state atau SWR/fetch biasa

### Supabase
- Client-side: `createBrowserClient` dari `@supabase/ssr`
- Server-side: `createServerClient` dari `@supabase/ssr` dengan cookies
- Service role key **hanya** boleh digunakan di server (API routes dan Server Components)
- Anon key boleh digunakan di client untuk operasi publik

### Supabase Storage
- Bucket: **`koiu`** (public, sudah ada)
- Project URL: `https://dghqpkyynxutqkcjcxht.supabase.co`
- Public URL format gambar: `https://dghqpkyynxutqkcjcxht.supabase.co/storage/v1/object/public/koiu/{path}`
- **Fitur yang menggunakan Storage**: upload gambar produk di admin products
- Path konvensi upload gambar produk: `products/{timestamp}-{filename}` (unik, no collision)
- Upload menggunakan Supabase browser client (`createClient().storage.from('koiu').upload(...)`)
- Setelah upload, simpan public URL ke kolom `coffees.image` di database
- `next.config.ts` wajib whitelist hostname `dghqpkyynxutqkcjcxht.supabase.co` untuk `next/image`
- Validasi file di client: tipe harus `image/*`, max size 5MB

### Styling (Tailwind)
- Mobile-first: mulai dari layout mobile, tambahkan breakpoint `md:`, `lg:`, `xl:`
- Gunakan Tailwind utility classes, hindari custom CSS kecuali sangat diperlukan
- Konsisten dengan color palette: biru = primary, kuning = best seller/warning, merah = error/danger, hijau = success
- Smooth transitions: gunakan `transition-all duration-200` atau sejenisnya
- Touch-friendly: button min 44x44px di mobile

### Security (wajib di setiap implementasi)
- Semua `app/api/admin/*` route.ts **harus** memanggil `verifyAdminSession()` dan return 401 jika null
- Password selalu disimpan dengan bcrypt, **tidak pernah plaintext**
- Validasi input di server-side untuk semua POST/PUT endpoints
- `admin_session` cookie: `httpOnly: true`, `sameSite: 'strict'`, `secure: true` (di production)
- Jangan pernah expose service role key, `OPENAI_API_KEY`, atau credentials ke client

### UX Patterns
- Loading states: skeleton atau spinner untuk setiap async operation
- Error states: pesan error yang jelas, tidak diam
- Optimistic updates untuk toggle cepat (availability varian)
- Konfirmasi sebelum operasi destruktif (hapus, cancel order)
- Format harga: gunakan `Intl.NumberFormat` dengan locale `id-ID`
- Format tanggal: gunakan locale `id-ID`

---

## Tracking Progress

Setiap kali selesai mengimplementasikan fitur:
1. Buka `CHECKLIST.md`
2. Ubah `[ ]` menjadi `[x]` untuk item yang sudah selesai
3. Update tabel **Progress Summary** di bagian bawah

---

## MCP Supabase

Project ini menggunakan **MCP (Model Context Protocol) Supabase** yang sudah dikonfigurasi di `.vscode/mcp.json` (project ref: `dghqpkyynxutqkcjcxht`).

### Kapan Menggunakan MCP Supabase
- **Eksplorasi schema**: Gunakan `mcp_supabase_list_tables` untuk melihat tabel yang ada sebelum menulis query atau type definitions
- **Verifikasi kolom**: Gunakan MCP untuk cek nama kolom eksak, tipe data, dan relasi foreign key sebelum menulis kode
- **Eksekusi SQL**: Gunakan `mcp_supabase_execute_sql` untuk explorasi data atau testing query selama development
- **Generate types**: Gunakan `mcp_supabase_generate_typescript_types` untuk auto-generate TypeScript types dari schema yang ada
- **Migrasi**: Gunakan `mcp_supabase_apply_migration` jika perlu menambahkan kolom atau tabel baru
- **Cek logs**: Gunakan `mcp_supabase_get_logs` untuk debug masalah query di production

### Prinsip Database
- **Data sudah ada dan production** — jangan pernah `DROP TABLE`, `TRUNCATE`, atau menghapus kolom yang sudah ada
- Boleh menambahkan kolom baru (dengan `DEFAULT` atau `nullable`) atau tabel baru jika dibutuhkan fitur tambahan
- Semua migrasi bersifat additive, tidak breaking
- Selalu verifikasi nama kolom via MCP sebelum menulis query untuk menghindari typo

---

## Database Schema (Supabase)

Tabel utama yang sudah ada di database (data live, jangan diubah strukturnya kecuali additive):
- `coffees` — produk dengan `coffee_variants`
- `coffee_variants` — varian per produk (size, price, cost_price, dll)
- `orders` + `order_items` + `order_fees` — sistem pesanan
- `recipes` + `recipe_ingredients` — resep per varian
- `ingredients` + `ingredient_categories` — master bahan baku
- `store_config` — konfigurasi toko
- `admin_users` — akun admin

> Sebelum menulis kode yang menyentuh database, gunakan MCP (`mcp_supabase_list_tables`, `mcp_supabase_execute_sql`) untuk verifikasi schema aktual.

---

## Fitur AI: Parsing Teks Order

Admin dapat mengetik atau paste teks natural language untuk membuat satu atau beberapa order sekaligus.

### Format Input

**Single order:**
```
pak arif palm sugar 250ml 2
```
→ 1 order untuk "pak arif" dengan 2x Palm Sugar 250ml

**Bulk order (multi-customer, multi-produk):**
```
hazelnut 1L 2 (Rifky, Bu Kiki)
karamel 250ml 1 (Rifky)
pandan 250ml 1 (Rifky)
Palm sugar 1L 1 (Ahmad)
Hazelnut 250ml 1
Latte 250ml 1
```
→ AI mengurai menjadi order per pelanggan:
- **Rifky**: hazelnut 1L ×1, karamel 250ml ×1, pandan 250ml ×1
- **Bu Kiki**: hazelnut 1L ×1
- **Ahmad**: Palm sugar 1L ×1
- **Unassigned**: Hazelnut 250ml ×1, Latte 250ml ×1

### Aturan Parsing
- Nama produk: fuzzy match ke produk yang ada di database (case-insensitive, toleran typo)
- Ukuran/varian: match ke size varian yang tersedia (250ml, 1L, 1 Liter, dll)
- Kuantitas: angka setelah nama ukuran
- Nama pelanggan dalam `(...)` — jika beberapa nama dipisah koma, bagi kuantitas secara merata (1 per orang)
- Baris tanpa nama pelanggan: masuk ke grup "Unassigned"
- AI mengembalikan structured JSON array of orders

### Alur UI
1. Tombol "Parse with AI" di halaman `/admin/orders`
2. Modal textarea untuk input teks
3. Kirim ke `POST /api/admin/orders/parse` (dilindungi verifyAdminSession)
4. Preview hasil parsing: kartu per pelanggan dengan item-item-nya
5. Setiap parsed order bisa diedit sebelum dikonfirmasi
6. Tombol "Create All Orders" → buat semua order sekaligus
7. Error state jika produk tidak ditemukan ditampilkan di preview (warning kuning per item)

---

## Order Status Flow

`pending` → `confirmed` → `preparing` → `ready` → `completed` / `cancelled`

Hanya order `completed` yang dihitung di analytics dan dashboard.

---

## Nomor HP Validation (Public Order)

- Strip semua karakter non-digit
- Panjang harus 10–15 digit
- Return 400 jika tidak valid
