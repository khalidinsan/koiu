# KOIU Coffee — Development Checklist

> Panduan implementasi berdasarkan ANALISIS_FUNGSI.md.
> Update status setiap selesai mengimplementasikan fitur:
> - `[ ]` = belum
> - `[~]` = sedang dikerjakan
> - `[ ]` = selesai

---

## 0. Project Setup

- [x] Init Next.js (latest) dengan TypeScript dan App Router
- [x] Setup Tailwind CSS v4
- [x] Install dependencies: `lucide-react`, `@supabase/supabase-js`, `@supabase/ssr`, `zustand`, `openai`
- [x] Konfigurasi environment variables (Supabase URL, anon key, service role key, `OPENAI_API_KEY`)
- [x] Konfigurasi Supabase client (server & client helpers)
- [x] Setup folder structure (`app/`, `components/`, `lib/`, `types/`, `stores/`)
- [x] Definisi TypeScript types untuk semua entity database (Coffee, Variant, Order, Ingredient, Recipe, Config, Admin)
- [x] Setup Zustand `useCartStore` (cart state publik + `persist` middleware ke `localStorage`)
- [x] Setup Zustand `useAdminStore` (UI state admin: filter orders, pagination, modal state)
- [x] Whitelist hostname Supabase Storage di `next.config.ts` untuk `next/image`

---

## 1. Public — Menu (`/`)

### 1.1 Layout & Loading
- [x] Skeleton animasi saat fetch data (grid 2 kolom)
- [x] Fetch data dari `/api/coffees` saat pertama buka
- [x] Error handling (silent — log ke console)

### 1.2 Header
- [x] Logo toko (`/logo.svg`)
- [x] Tombol Instagram (buka `https://www.instagram.com/koiucoffee` di tab baru)

### 1.3 Hero Section
- [x] Nama toko dinamis dari config database (`storeName`)
- [x] Sub-teks statis: "Home brewed, taste approved"

### 1.4 Search Bar
- [x] Input teks filter real-time
- [x] Matching: nama produk ATAU deskripsi (case-insensitive)
- [x] Filter bersamaan dengan kategori (AND logic)

### 1.5 Filter Kategori
- [x] Tombol pill horizontal scrollable
- [x] Tombol "All" selalu di posisi pertama
- [x] Kategori unik otomatis dari data produk
- [x] Active state: warna biru solid

### 1.6 Grid Produk (2 kolom)
- [x] Gambar rasio 1:1 dengan `object-cover`
- [x] Badge "Best Seller" (kuning) jika `bestSeller = true`
- [x] Badge diskon (merah, "-XX%") jika `originalPrice > price`
- [x] Nama dan deskripsi (max 2 baris, truncate)
- [x] Selector varian (pills) — muncul jika varian > 1
- [x] Varian habis: disabled dan label "(Habis)"
- [x] Harga aktif (biru bold) + harga coret jika diskon
- [x] Kontrol Add / qty +/- (lihat 1.7)

### 1.7 Kontrol Keranjang per Produk
- [x] Tombol "Add" jika qty = 0, membuka Modal Catatan
- [x] Tombol `-` / qty / `+` jika qty > 0
- [x] `+` tidak bisa melebihi stok tersedia
- [x] `-` hingga 0 → hapus dari keranjang
- [x] Stok habis: tombol Add disabled

### 1.8 Modal Catatan Item
- [x] Tampilkan nama produk yang dipilih
- [x] Input teks catatan (opsional)
- [x] Tombol "Batal" — tutup tanpa menambah
- [x] Tombol "Tambah ke Keranjang" — tambah dengan catatan

### 1.9 Keranjang (Cart State — Zustand)
- [x] `useCartStore` dengan `persist` middleware ke `localStorage` (key: `coffee-cart`)
- [x] Auto-load saat halaman pertama buka (Zustand persist handles ini)
- [x] Auto-save setiap perubahan (Zustand persist handles ini)
- [x] Item unik berdasarkan kombinasi `coffeeId + variantId + itemNotes`

### 1.10 Floating Cart Bar
- [x] Sticky di bawah layar, hanya muncul jika keranjang tidak kosong
- [x] Tampilkan total item dan total harga
- [x] Klik → redirect ke `/checkout`

### 1.11 Footer
- [x] Teks copyright statis

---

## 2. Public — Checkout (`/checkout`)

### 2.1 Guard Kosong
- [x] Jika keranjang kosong: tampilkan ilustrasi + tombol "Kembali Belanja" → redirect `/`

### 2.2 Header
- [x] Tombol panah kiri → redirect ke `/`
- [x] Judul "Konfirmasi Pesanan"

### 2.3 Ringkasan Pesanan
- [x] Daftar semua item di keranjang
- [x] Per item: gambar (80x80), nama, varian (biru), harga satuan + harga coret
- [x] Kontrol kuantitas `-` / `+` (qty 0 → hapus item)
- [x] Tombol hapus item (ikon sampah merah)
- [x] Input catatan per item (real-time simpan ke localStorage)

### 2.4 Total Harga
- [x] `SUM(price × quantity)` semua item

### 2.5 Lokasi Pengambilan
- [x] Tampilkan `pickup_address` dari config
- [x] Tombol "Buka di Google Maps" → buka `pickup_map_link` di tab baru

### 2.6 Form Data Pemesan
- [x] Input Nama (required)
- [x] Input No. HP (tel, required)
- [x] Textarea Catatan Umum (opsional)

### 2.7 Submit Pesanan
- [x] Validasi: keranjang tidak kosong + nama + HP terisi
- [x] `POST /api/orders` dengan data order
- [x] Buat teks pesan WhatsApp berformat lengkap
- [x] Buka wa.me dengan nomor admin dari config
- [x] Hapus `coffee-cart` dari localStorage
- [x] Alert sukses + nomor pesanan
- [x] Redirect ke `/` setelah 2 detik
- [x] Alert error jika backend gagal

---

## 3. API Routes — Public

### 3.1 `GET /api/coffees`
- [x] Return daftar produk aktif beserta varian
- [x] Include konfigurasi toko (storeName, currency)

### 3.2 `POST /api/orders`
- [x] Validasi nomor HP (10–15 digit)
- [x] Simpan order ke database dengan status `pending`
- [x] Return `orderNumber` yang di-generate

---

## 4. Admin — Authentication

### 4.1 Login Page (`/admin/login`)
- [x] Form email + password
- [x] Toggle show/hide password
- [x] Spinner + "Signing in..." saat submit
- [x] Pesan error merah jika gagal
- [x] `POST /api/admin/login`

### 4.2 `POST /api/admin/login`
- [x] Verifikasi email di tabel `admin_users`
- [x] Verifikasi password via bcrypt
- [x] Set cookie `admin_session` (httpOnly, SameSite=strict, 24 jam)
- [x] Redirect ke `/admin/dashboard` jika berhasil

### 4.3 `POST /api/admin/logout`
- [x] Hapus cookie `admin_session`
- [x] Return sukses

### 4.4 `POST /api/admin/init`
- [x] Hanya jalan jika belum ada admin di database
- [x] Buat akun `admin@koiucoffee.com` / `admin123456`

### 4.5 `verifyAdminSession()` middleware helper
- [x] Ambil dan decode cookie `admin_session`
- [x] Return `adminId` atau `null`
- [x] Semua endpoint admin gunakan helper ini → 401 jika null

### 4.6 Frontend 401 Guard
- [x] Setiap halaman admin: jika response 401 → `router.push('/admin/login')`

---

## 5. Admin Layout & Navigasi

### 5.1 Admin Layout Wrapper
- [x] Layout dengan sidebar + content area
- [x] Auth check saat mount (redirect jika tidak login)

### 5.2 Sidebar
- [x] Menu: Dashboard, Orders, Products, Ingredients, Configuration, Sales Reports, Profile, Logout
- [x] Active state berdasarkan URL saat ini
- [x] Logout memanggil `POST /api/admin/logout` lalu redirect

### 5.3 Responsif Mobile Sidebar
- [x] Sidebar tersembunyi di layar < lg
- [x] Tombol hamburger di header mobile
- [x] Overlay gelap saat sidebar terbuka
- [x] Tutup dengan klik overlay atau tombol X

---

## 6. Admin — Dashboard (`/admin/dashboard`)

### 6.1 Date Range Control
- [x] Quick buttons: Today, 7D, 30D, 90D, 1Y
- [x] Custom date picker (start + end)
- [x] Pilihan period: Daily / Monthly / Yearly
- [x] Fetch ulang saat tanggal atau period berubah

### 6.2 Summary Cards (8 kartu)
- [x] Total Orders
- [x] Total Revenue
- [x] Total Profit
- [x] Total Cost (HPP)
- [x] Profit Margin (%)
- [x] Avg Order Value
- [x] Today's Orders
- [x] Today's Revenue + indikator growth (panah hijau/merah + %)

### 6.3 Revenue & Profit Line Chart
- [x] Dua garis: Revenue (biru) + Profit (hijau)
- [x] Sumbu X: tanggal berdasarkan period
- [x] Tooltip hover
- [x] Hanya order `completed`

### 6.4 Order Volume Bar Chart
- [x] Bar chart jumlah order per periode
- [x] Warna biru solid

### 6.5 Analisis Profitabilitas Produk
- [x] Tabel per varian: nama, harga jual, HPP, profit, margin %
- [x] Badge warna margin: Excellent (hijau), Good (biru), Average (kuning), Poor (oranye), Loss (merah)

### 6.6 Top Selling Products
- [x] 5 produk terlaris berdasarkan revenue
- [x] Nama, unit terjual, total revenue

### 6.7 `GET /api/admin/analytics`
- [x] Query berdasarkan `startDate`, `endDate`, `period`
- [x] Return semua data analytics (summary + chart data + products)

---

## 7. Admin — Orders (`/admin/orders`)

### 7.1 Filter & Pencarian
- [x] Dropdown status: All / Pending / Confirmed / Preparing / Ready / Completed / Cancelled
- [x] Search bar (nama, HP, nomor order) — real-time query ke backend
- [x] Pagination: 20 order per halaman, prev/next, total info

### 7.2 Tabel Order
- [x] Nomor order + waktu (format lokal ID)
- [x] Nama + HP pelanggan
- [x] Badge status berwarna sesuai status
- [x] Total amount
- [x] Metode pembayaran
- [x] Tombol aksi: Detail, Edit, Update Status, Cetak Struk, Hapus

### 7.3 Modal Detail Order
- [x] Nomor order, status, waktu dibuat
- [x] Data pelanggan (nama, HP, catatan)
- [x] Daftar item (nama, varian, qty, harga satuan, subtotal, catatan item)
- [x] Biaya tambahan (jika ada)
- [x] Total amount
- [x] Metode pembayaran + waktu pickup
- [x] Tombol "Lihat Resep" per item → Modal Resep (7.10)

### 7.4 Modal Update Status
- [x] Dropdown status
- [x] Input catatan pelanggan
- [x] Dropdown metode pembayaran (Cash / Transfer)
- [x] Input waktu pickup (datetime-local)
- [x] `PUT /api/admin/orders`

### 7.5 Buat Order Manual (Modal)
- [x] Form data pelanggan (nama, HP, catatan)
- [x] Dropdown status awal
- [x] Metode pembayaran
- [x] Waktu pickup
- [x] Form dinamis item (produk → varian autoselect harga → qty → hapus)
- [x] Form dinamis biaya tambahan (nama + nominal)
- [x] Total otomatis: `SUM(item × qty) + SUM(fee)`
- [x] `POST /api/admin/orders`

### 7.6 Edit Order (Modal)
- [x] Pre-fill semua data order yang ada
- [x] Replace item dan fee sepenuhnya saat submit
- [x] `PUT /api/admin/orders` dengan `orderId`
- [x] Disabled untuk order `completed`

### 7.7 Hapus Order
- [x] Konfirmasi dialog
- [x] `DELETE /api/admin/orders?id=...`

### 7.8 Modal Cetak Struk (Receipt)
- [x] Format thermal 80mm
- [x] Header: nama toko
- [x] Nomor order + tanggal/waktu
- [x] Data pelanggan
- [x] Tabel item (nama, qty, harga)
- [x] Biaya tambahan
- [x] Total
- [x] Footer: metode pembayaran, status, waktu pickup

### 7.9 Ekspor dari Struk
- [x] Print via browser (`window.print()`)
- [x] Download PNG (screenshot DOM)
- [x] Download PDF (thermal 80mm)

### 7.10 Modal Resep Item
- [x] Fetch dari `GET /api/admin/variants/[variantId]`
- [x] Tampilkan bahan, kuantitas, biaya per bahan, total HPP

### 7.11 `GET /api/admin/orders`
- [x] Query dengan filter status, search, pagination
- [x] Return orders + total count

### 7.12 `POST /api/admin/orders`
- [x] Buat order baru dengan items dan fees

### 7.13 `PUT /api/admin/orders`
- [x] Update status / data order / items (replace)

### 7.14 `DELETE /api/admin/orders`
- [x] Hapus order berdasarkan id

### 7.15 AI Order Parser — Modal UI
- [x] Tombol "Parse with AI" di halaman orders
- [x] Modal textarea untuk input teks natural language
- [x] Loading state saat AI sedang memproses
- [x] Preview hasil parsing: kartu per pelanggan dengan daftar item
- [x] Warning kuning per item jika produk/varian tidak ditemukan di database
- [x] Tombol edit per parsed order sebelum konfirmasi
- [x] Tombol "Create All Orders" → buat semua order sekaligus
- [x] Reset state modal setelah berhasil

### 7.16 `POST /api/admin/orders/parse`
- [x] Dilindungi `verifyAdminSession()`
- [x] Fetch daftar produk + varian dari database untuk context AI
- [x] Kirim teks ke OpenAI API (GPT-4o mini) dengan system prompt berisi daftar produk
- [x] Parsing aturan: `(nama1, nama2)` → bagi kuantitas 1 per orang; tanpa nama → "Unassigned"
- [x] Return structured JSON: array of `{ customerName, items: [{ variantId, productName, size, qty, matched: boolean }] }`
- [x] Error handling: API key tidak ada, OpenAI timeout, JSON response invalid

---

## 8. Admin — Products (`/admin/products`)

### 8.1 Tabel Produk
- [x] Gambar + nama + deskripsi (1 baris)
- [x] Badge "Best Seller"
- [x] Kategori (badge biru)
- [x] Per varian: ikon available/unavailable, nama size, harga, tombol toggle, tombol resep
- [x] HPP, profit, margin % per varian dengan warna
- [x] Badge status produk keseluruhan
- [x] Tombol Edit dan Hapus

### 8.2 Toggle Ketersediaan Varian (Inline)
- [x] Available → set `available=false, stock=0` via `PUT /api/admin/stock`
- [x] Unavailable → set `available=true, stock=100`
- [x] Optimistic update di UI

### 8.3 Tambah Produk Baru (Modal)
- [x] Nama, deskripsi, kategori, best seller (checkbox)
- [x] Upload gambar produk: `<input type="file">`, validasi `image/*` max 5MB, upload ke Supabase Storage bucket `koiu` path `products/{timestamp}-{filename}`, simpan public URL ke `coffees.image`
- [x] Preview gambar setelah upload berhasil
- [x] Form dinamis varian (size, price, originalPrice, available)
- [x] Default 2 varian (250ml @ 13.000, 1 Liter @ 50.000)
- [x] `POST /api/admin/products`

### 8.4 Edit Produk (Modal)
- [x] Pre-fill semua data termasuk gambar existing
- [x] Upload gambar baru (opsional) — jika ada file baru, upload ke Storage sebelum submit
- [x] Identifikasi varian existing via `id`
- [x] `PUT /api/admin/products`

### 8.5 Hapus Produk
- [x] Modal konfirmasi dengan nama produk
- [x] `DELETE /api/admin/products?id=...`

### 8.6 `GET /api/admin/products`
- [x] Return semua produk dengan varian + HPP data

### 8.7 `POST /api/admin/products`
- [x] Buat produk baru + varian

### 8.8 `PUT /api/admin/products`
- [x] Update produk + varian

### 8.9 `DELETE /api/admin/products`
- [x] Hapus produk (cascade ke varian)

### 8.10 `PUT /api/admin/stock`
- [x] Update availability dan stock varian

---

## 9. Admin — Recipes (`/admin/recipes/[variantId]`)

### 9.1 Header
- [x] Nama produk + ukuran varian sebagai judul
- [x] Harga jual varian di kanan atas
- [x] Tombol "Back to Products" → `/admin/products`

### 9.2 Kartu Ringkasan HPP (4 kartu, read-only)
- [x] HPP (Cost Price)
- [x] Profit Amount
- [x] Profit Margin (%) — hijau/merah
- [x] Ingredients Count

### 9.3 Tabel Bahan Resep
- [x] Kolom: Ingredient, Quantity, Unit Cost, Total Cost, Notes, Actions
- [x] Per baris: nama bahan, qty + satuan, harga satuan, total cost, catatan
- [x] Tombol Edit (inline) dan Hapus

### 9.4 Mode Edit Inline Bahan
- [x] Qty berubah ke input angka (step=0.01)
- [x] Catatan berubah ke textarea
- [x] Tombol Save → `PUT /api/admin/recipe-ingredients/[id]`
- [x] Kembali read-only + refresh setelah save

### 9.5 Tambah Bahan (Panel)
- [x] Dropdown pilih bahan dari master ingredients
- [x] Preview bahan saat dipilih (unit, harga, stok)
- [x] Input kuantitas (step=0.01)
- [x] Preview biaya real-time (`qty × cost_per_unit`)
- [x] Input catatan (opsional)
- [x] Buat resep baru otomatis jika belum ada
- [x] Tombol Add + Cancel
- [x] Validasi: bahan dipilih + qty > 0

### 9.6 Kalkulasi HPP Otomatis
- [x] Setiap perubahan bahan → fetch ulang data varian
- [x] Backend update `estimated_cost` di `recipes`
- [x] Backend update `cost_price`, `profit_amount`, `profit_percentage` di `coffee_variants`

### 9.7 `GET /api/admin/variants/[variantId]` (atau pattern serupa)
- [x] Return data varian + resep + bahan + HPP

### 9.8 `GET /api/admin/recipes`
- [x] Return resep berdasarkan variantId

### 9.9 `POST /api/admin/recipes`
- [x] Buat resep baru untuk varian

### 9.10 `POST /api/admin/recipe-ingredients`
- [x] Tambah bahan ke resep

### 9.11 `PUT /api/admin/recipe-ingredients/[id]`
- [x] Update qty dan catatan bahan

### 9.12 `DELETE /api/admin/recipe-ingredients/[id]` (atau `?id=`)
- [x] Hapus bahan dari resep

---

## 10. Admin — Ingredients (`/admin/ingredients`)

### 10.1 Summary Stats (4 kartu)
- [x] Total Ingredients
- [x] Active
- [x] Low Stock (`current_stock <= minimum_stock && > 0`)
- [x] Out of Stock (`current_stock <= 0`)

### 10.2 Filter & Pencarian
- [x] Search bar (nama / deskripsi, client-side)
- [x] Dropdown filter kategori (dari database)
- [x] Dropdown filter status (All / Active / Inactive)
- [x] AND logic untuk semua filter

### 10.3 Tabel Ingredients
- [x] Kolom: Name, Category, Unit Price, Stock, Supplier, Status, Actions
- [x] Badge kategori berwarna (dari field `color`)
- [x] Harga per unit + info paket (jika ada `package_size` dan `package_price`)
- [x] Stok saat ini + min stok (merah/oranye jika rendah)
- [x] Badge Active/Inactive
- [x] Tombol Edit dan Hapus

### 10.4 Tambah Bahan Baru (Modal)
- [x] Nama (required), deskripsi, unit (dropdown), kategori (dropdown)
- [x] Harga per unit, supplier, minimum stock, current stock
- [x] Checkbox status active
- [x] Toggle Auto Calculate: Package Size + Package Price → auto-hitung `cost_per_unit` real-time
- [x] `POST /api/admin/ingredients`

### 10.5 Edit Bahan (Modal)
- [x] Pre-fill semua data
- [x] Auto Calculate aktif otomatis jika ada `package_size` dan `package_price`
- [x] `PUT /api/admin/ingredients/[id]`

### 10.6 Hapus Bahan
- [x] Konfirmasi dialog
- [x] `DELETE /api/admin/ingredients/[id]`

### 10.7 `GET /api/admin/ingredients`
- [x] Return semua bahan + kategori

### 10.8 `POST /api/admin/ingredients`
- [x] Tambah bahan baru

### 10.9 `PUT /api/admin/ingredients/[id]`
- [x] Update bahan

### 10.10 `DELETE /api/admin/ingredients/[id]`
- [x] Hapus bahan

### 10.11 `GET /api/admin/ingredients/categories`
- [x] Return semua kategori bahan (id, name, description, color)

---

## 11. Admin — Reports (`/admin/reports`)

### 11.1 Filter Tanggal
- [x] Preset dropdown: Today, Yesterday, Last 7 days, Last 30 days, This month, Last month, Custom range
- [x] Custom range: dua input date saat pilih "Custom range"
- [x] Auto-fetch saat preset/date berubah
- [x] Tombol Refresh manual

### 11.2 Kartu Metrik Utama (4 kartu)
- [x] Total Revenue
- [x] Total Orders
- [x] Total Customers (HP unik)
- [x] Avg. Order Value

### 11.3 Tabel Daily Sales
- [x] Per tanggal: jumlah order + revenue
- [x] Format tanggal singkat lokal ID ("3 Apr")

### 11.4 Order Status Breakdown
- [x] Per status: nama, jumlah order, persentase

### 11.5 Payment Method Breakdown
- [x] Cash vs Transfer
- [x] Jumlah order, total revenue, persentase

### 11.6 Hourly Sales Pattern
- [x] Data per jam (0–23)
- [x] Jumlah order + revenue per jam

### 11.7 Top Products
- [x] 5 produk terlaris berdasarkan revenue
- [x] Nama, jumlah unit, total revenue

### 11.8 Export CSV
- [x] Tombol "Export CSV" (hijau)
- [x] `POST /api/admin/reports/export` dengan `{ startDate, endDate, format: 'csv' }`
- [x] Download file `sales-report-[start]-to-[end].csv`
- [x] Kolom: order_id, order_number, order_date, customer_name, customer_phone, product_name, variant_size, quantity, unit_price, subtotal, order_total, payment_method, status, notes

### 11.9 `GET /api/admin/reports`
- [x] Query berdasarkan `startDate`, `endDate`
- [x] Return semua data laporan

### 11.10 `POST /api/admin/reports/export`
- [x] Generate dan return file CSV

---

## 12. Admin — Config (`/admin/config`)

### 12.1 Form Konfigurasi
- [x] Nama Toko (`store_name`)
- [x] Simbol Mata Uang (`currency`)
- [x] Nomor WhatsApp Admin (`admin_whatsapp`)
- [x] Alamat Pengambilan (`pickup_address`)
- [x] Koordinat (`pickup_coordinates`)
- [x] Google Maps Link (`pickup_map_link`)

### 12.2 Simpan Konfigurasi
- [x] Tombol "Save Configuration"
- [x] `PUT /api/admin/config`
- [x] Pesan sukses/error di atas form

### 12.3 `GET /api/admin/config`
- [x] Return konfigurasi toko

### 12.4 `PUT /api/admin/config`
- [x] Update konfigurasi

---

## 13. Admin — Profile (`/admin/profile`)

### 13.1 Kartu Informasi (Read-only)
- [x] Admin ID, email, tanggal dibuat, tanggal update

### 13.2 Form Update Email
- [x] Input new email (pre-filled email saat ini)
- [x] Input current password (toggle show/hide)
- [x] `PUT /api/admin/profile` dengan `{ action: 'update_email', email, currentPassword }`
- [x] Pesan sukses/error

### 13.3 Form Update Password
- [x] Input current password + new password + confirm (semua dengan toggle show/hide)
- [x] Validasi client-side: new === confirm, minimal 8 karakter
- [x] `PUT /api/admin/profile` dengan `{ action: 'update_password', currentPassword, newPassword }`
- [x] Clear semua field setelah berhasil

### 13.4 `GET /api/admin/profile`
- [x] Return data admin yang sedang login

### 13.5 `PUT /api/admin/profile`
- [x] Handle `action: 'update_email'` dan `action: 'update_password'`
- [x] Verifikasi `currentPassword` via bcrypt sebelum update

---

## 14. Cross-Cutting Concerns

### 14.1 Security
- [x] Semua endpoint admin dilindungi `verifyAdminSession()`
- [x] Cookie `httpOnly`, `SameSite=strict`
- [x] Password disimpan dengan bcrypt (bukan plaintext)
- [x] Validasi input di semua API routes (server-side)
- [x] Tidak ada credential/secret di client-side code
- [x] Supabase service role key hanya digunakan di server

### 14.2 Responsive & Mobile Friendly
- [x] Semua halaman publik responsive (mobile-first)
- [x] Semua halaman admin responsive
- [x] Sidebar mobile dengan overlay
- [x] Touch-friendly button sizes (min 44px)
- [x] Scrollable horizontal untuk tabel di mobile

### 14.3 UX & Performance
- [x] Loading states di semua async operations
- [x] Smooth transitions/animations (Tailwind transition utilities)
- [x] Optimistic updates untuk toggle availability
- [x] Consistent error handling dan feedback

### 14.4 Scalability
- [x] Pagination di semua list yang bisa besar (orders)
- [x] Supabase queries menggunakan index (tidak full-scan)
- [x] Server Components untuk halaman yang tidak butuh interaktivitas
- [x] Client Components hanya untuk bagian yang butuh state/interaktivitas

---

## 15. Orders Page UX Improvements

### 15.1 Quick Status Update (Inline)
- [x] Tambah inline status dropdown langsung di kolom Status pada tabel
- [x] Klik status badge → muncul dropdown pilihan status tanpa buka modal
- [x] Optimistic update: ubah badge langsung, rollback jika gagal
- [x] `OrderStatusModal` tetap ada untuk edit notes/payment/pickup

### 15.2 Order Count per Status di Filter Pills
- [x] Fetch jumlah order per status saat load halaman
- [x] Tampilkan badge angka di sebelah label: `Pending (5)`, `Ready (3)`, dst.
- [x] Badge hilang / menjadi 0 jika tidak ada order

### 15.3 Bulk Actions
- [x] Tambah checkbox di setiap row + checkbox "Select All" di header
- [x] Bulk action bar muncul di atas tabel saat ada row dipilih
- [x] Aksi bulk: "Mark Confirmed", "Mark Preparing", "Delete Selected"
- [x] `POST /api/admin/orders/bulk` dengan `{ action, ids[] }`
- [x] Reset selection setelah aksi berhasil

### 15.4 Auto-Refresh / Live Polling
- [x] Polling tiap 30 detik saat halaman aktif (`setInterval` dibersihkan di cleanup)
- [x] Toggle button "Live" (aktif/nonaktif) di header halaman
- [x] Toast notifikasi saat ada order baru ditemukan: "2 new orders"
- [x] Badge merah di tombol "Live" saat polling off

### 15.5 Mobile Card View
- [x] Tampilan card untuk mobile (`block md:hidden`) sebagai alternatif tabel
- [x] Tabel tetap tampil di desktop (`hidden md:block`)
- [x] Card berisi: order number, customer name, status badge, total, payment
- [x] Swipe kanan: shortcut "Update Status" — swipe kiri: shortcut "Delete"
- [x] Atau: tombol aksi utama (Detail, Status) di bawah card

### 15.6 Sound Notification untuk Order Baru
- [x] Audio beep pendek saat polling menemukan order baru
- [x] Hanya berbunyi jika tab aktif (pakai `document.hidden`)
- [x] Toggle on/off di localStorage (tetap ingat preferensi)
- [x] Ikon 🔔/🔕 kecil di samping tombol "Live"

### 15.7 Undo Delete (Soft Delete via Toast)
- [x] Hapus `confirm()` dialog — ganti dengan toast "Order dihapus" + tombol Undo
- [x] Actual DELETE ke API ditunda 5 detik
- [x] Jika Undo diklik sebelum 5 detik: batalkan delete, kembalikan order ke list
- [x] Jika timeout habis: kirim DELETE ke API

---

## Progress Summary

| Area | Total | Done |
|------|-------|------|
| Project Setup | 10 | 10 |
| Public Menu | 21 | 21 |
| Public Checkout | 13 | 13 |
| API Public | 4 | 4 |
| Auth | 9 | 9 |
| Admin Layout | 8 | 8 |
| Dashboard | 14 | 14 |
| Orders | 27 | 27 |
| Products | 14 | 0 |
| Recipes | 13 | 0 |
| Ingredients | 14 | 0 |
| Reports | 12 | 12 |
| Config | 6 | 6 |
| Profile | 8 | 8 |
| Cross-Cutting | 12 | 12 |
| Orders UX v2 | 19 | 19 |
| **TOTAL** | **206** | **144** |
