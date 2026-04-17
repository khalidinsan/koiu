# Analisis Fungsi Lengkap — KOIU Coffee App

> Dokumen ini adalah referensi rewrite. Hanya membahas **fungsi aplikasi**, bukan tech stack.
> Database dan data dipertahankan 100%.

---

## Daftar Isi

1. [Gambaran Umum Aplikasi](#1-gambaran-umum-aplikasi)
2. [Halaman Publik — Menu (/)](#2-halaman-publik--menu-)
3. [Halaman Publik — Checkout (/checkout)](#3-halaman-publik--checkout-checkout)
4. [Admin — Login (/admin/login)](#4-admin--login-adminlogin)
5. [Admin — Dashboard (/admin/dashboard)](#5-admin--dashboard-admindashboard)
6. [Admin — Orders (/admin/orders)](#6-admin--orders-adminorders)
7. [Admin — Products (/admin/products)](#7-admin--products-adminproducts)
8. [Admin — Recipes (/admin/recipes/[variantId])](#8-admin--recipes-adminrecipesvariantid)
9. [Admin — Ingredients (/admin/ingredients)](#9-admin--ingredients-adminIngredients)
10. [Admin — Reports (/admin/reports)](#10-admin--reports-adminreports)
11. [Admin — Config (/admin/config)](#11-admin--config-adminconfig)
12. [Admin — Profile (/admin/profile)](#12-admin--profile-adminprofile)
13. [Navigasi Admin (Sidebar)](#13-navigasi-admin-sidebar)
14. [Sistem Autentikasi Admin](#14-sistem-autentikasi-admin)
15. [Alur Data & Relasi Antar Fitur](#15-alur-data--relasi-antar-fitur)

---

## 1. Gambaran Umum Aplikasi

Aplikasi ini adalah sistem pemesanan kopi bernama **KOIU Coffee** dengan dua bagian utama:

- **Publik**: Pelanggan melihat menu, memilih produk, dan membuat pesanan yang dikirim via WhatsApp.
- **Admin**: Panel manajemen untuk order, produk, bahan baku, resep, laporan, dan konfigurasi toko.

---

## 2. Halaman Publik — Menu (`/`)

Halaman utama yang dilihat pelanggan.

### 2.1 Tampilan & Loading
- Saat pertama buka, data produk dan konfigurasi toko di-fetch dari API `/api/coffees`.
- Selama loading, ditampilkan skeleton animasi di layar.
- Apabila fetch gagal, error di-log ke console (tidak ada pesan error ke user).

### 2.2 Header
- Menampilkan logo toko (file `/logo.svg`).
- Tombol Instagram — membuka `https://www.instagram.com/koiucoffee` di tab baru.

### 2.3 Hero Section
- Teks sambutan dinamis menggunakan `storeName` dari config database.
- Sub-teks statis: "Home brewed, taste approved".

### 2.4 Pencarian Produk (Search Bar)
- Input teks untuk memfilter produk secara real-time.
- Kriteria pencocokan: **nama produk** ATAU **deskripsi produk** (case-insensitive).
- Filter aktif bersamaan dengan filter kategori (keduanya harus match).

### 2.5 Filter Kategori
- Tombol-tombol pill horizontal (scrollable) untuk memfilter produk berdasarkan kategori.
- Selalu ada tombol **"All"** di posisi pertama.
- Daftar kategori dibuat otomatis dari data produk (unik, tanpa duplikat).
- Kategori yang aktif ditandai dengan warna biru solid.

### 2.6 Grid Produk
- Produk ditampilkan dalam grid 2 kolom.
- Setiap produk menampilkan:
  - **Gambar produk** (rasio 1:1, object-cover).
  - **Badge "Best Seller"** (kuning) — ditampilkan jika `bestSeller = true`.
  - **Badge diskon** (merah, contoh: "-20%") — ditampilkan jika `originalPrice > price`.
  - **Nama produk**.
  - **Deskripsi produk** (max 2 baris, terpotong jika panjang).
  - **Selector varian** (pills) — hanya muncul jika produk punya lebih dari 1 varian. Varian yang habis/tidak tersedia dinonaktifkan (disabled) dan diberi label "(Habis)".
  - **Harga aktif** (biru bold) dan harga coret jika ada diskon.
  - **Kontrol + / - / Add** (lihat 2.7).

### 2.7 Kontrol Tambah ke Keranjang (per Produk)
- **Jika produk belum ada di keranjang (qty = 0)**:
  - Tombol "Add" (biru) muncul.
  - Klik "Add" → membuka **Modal Catatan Item** (lihat 2.8).
- **Jika produk sudah ada di keranjang (qty > 0)**:
  - Tombol `-` dan `+` muncul dengan angka kuantitas di tengah.
  - `+` menambah kuantitas (tidak bisa melebihi stok yang tersedia).
  - `-` mengurangi kuantitas. Jika mencapai 0, item dihapus dari keranjang.
- Produk yang stoknya habis (`available = false` atau `stock <= 0`): tombol Add dinonaktifkan.

### 2.8 Modal Catatan Item
- Muncul saat user klik tombol "Add" untuk pertama kali pada sebuah produk.
- Menampilkan nama produk yang dipilih.
- Input teks untuk catatan khusus (contoh: "less sugar", "extra hot").
- Catatan bersifat opsional (boleh kosong).
- Tombol "Batal" — menutup modal tanpa menambah item.
- Tombol "Tambah ke Keranjang" — menutup modal dan menambahkan item ke keranjang dengan catatan yang diisi.

### 2.9 Keranjang (Cart State)
- Keranjang tersimpan di **`localStorage`** dengan key `coffee-cart`.
- Otomatis di-load saat halaman pertama kali dibuka.
- Otomatis di-save setiap ada perubahan.
- Item keranjang berisi: `coffeeId`, `variantId`, `name`, `size`, `price`, `originalPrice`, `image`, `quantity`, `itemNotes`.
- Dua item dianggap berbeda jika berbeda `coffeeId`, `variantId`, ATAU `itemNotes`.

### 2.10 Tombol Floating Cart (Bottom Bar)
- Muncul di bawah layar (sticky) hanya jika keranjang tidak kosong.
- Menampilkan total item dan total harga.
- Klik → redirect ke `/checkout`.

### 2.11 Footer
- Teks copyright sederhana (statis).

---

## 3. Halaman Publik — Checkout (`/checkout`)

Halaman konfirmasi pesanan sebelum dikirim ke admin via WhatsApp.

### 3.1 Guard Kosong
- Jika keranjang kosong → halaman menampilkan ilustrasi "Keranjang Kosong" dengan tombol "Kembali Belanja" → redirect ke `/`.

### 3.2 Header
- Tombol panah kiri → redirect ke `/`.
- Judul "Konfirmasi Pesanan".

### 3.3 Ringkasan Pesanan
Daftar semua item di keranjang. Per item ditampilkan:
- Gambar (80x80px thumbnail).
- Nama produk dan ukuran/varian (biru).
- Harga satuan + harga coret jika ada diskon.
- **Kontrol kuantitas** (`-` dan `+`) — mengubah langsung, jika kuantitas turun ke 0 item dihapus.
- **Tombol hapus item** (ikon tempat sampah merah) — menghapus item dari keranjang.
- **Input catatan item** — text input di bawah setiap item untuk mengisi atau mengubah catatan (contoh: "less sugar"). Tersimpan real-time ke `localStorage`.

### 3.4 Total Harga
- Ditampilkan di bawah daftar item sebagai `SUM(price × quantity)` semua item.

### 3.5 Lokasi Pengambilan
- Menampilkan alamat toko dari konfigurasi database (`pickup_address`).
- Tombol "Buka di Google Maps" — membuka `pickup_map_link` dari config di tab baru.

### 3.6 Form Data Pemesan
Input yang wajib diisi:
- **Nama** (text, required)
- **No. HP** (tel, required)
- **Catatan Umum** (textarea, opsional) — catatan untuk keseluruhan pesanan.

### 3.7 Proses Submit Pesanan
Saat tombol "Pesan via WhatsApp" ditekan:
1. **Validasi**: keranjang tidak kosong + nama + no. HP harus terisi.
2. **Kirim ke backend** (`POST /api/orders`):
   - Menyimpan order ke database dengan status `pending`.
   - Mendapatkan `orderNumber` yang di-generate otomatis.
3. **Jika backend berhasil**:
   - Membuat teks pesan WhatsApp berformat lengkap (nama, no HP, detail item per baris, catatan item, total, nomor order).
   - Membuka WhatsApp ke nomor admin (`adminWhatsApp` dari config) dengan teks tersebut via `wa.me/...`.
   - Menghapus `coffee-cart` dari `localStorage`.
   - Menampilkan alert sukses dengan nomor pesanan.
   - Redirect ke `/` setelah 2 detik.
4. **Jika backend gagal**: alert "Gagal membuat pesanan. Silakan coba lagi."

---

## 4. Admin — Login (`/admin/login`)

### 4.1 Form Login
- Input **Email** (type=email, required, placeholder: `admin@koiucoffee.com`).
- Input **Password** (type=password, required).
- Toggle tampilkan/sembunyikan password (ikon mata).
- Tombol **Sign In**.

### 4.2 Proses Login
1. Submit form → `POST /api/admin/login` dengan `{ email, password }`.
2. Backend memverifikasi email di tabel `admin_users` dan password via bcrypt.
3. Jika valid: session token (base64 dari `adminId:timestamp`) disimpan sebagai cookie `admin_session` (httpOnly, SameSite=strict, 24 jam), redirect ke `/admin/dashboard`.
4. Jika tidak valid: pesan error merah ditampilkan di atas form.
5. Selama proses: tombol berubah menjadi spinner + teks "Signing in...".

### 4.3 Inisialisasi Admin (`/api/admin/init`)
- Endpoint POST khusus untuk membuat akun admin pertama kali.
- Hanya bisa dijalankan jika belum ada admin di database.
- Membuat akun dengan email `admin@koiucoffee.com` dan password `admin123456`.
- Mengembalikan credentials dalam response (untuk setup awal saja).

---

## 5. Admin — Dashboard (`/admin/dashboard`)

Halaman analytics bisnis dengan grafik dan metrik.

### 5.1 Kontrol Rentang Tanggal
- **Quick date buttons**: Today, 7D, 30D, 90D, 1Y.
- **Custom date picker**: pilih tanggal start dan end secara manual (menggunakan DatePicker).
- **Pilihan period agregasi**: Daily / Monthly / Yearly — mempengaruhi granularitas grafik.
- Setiap perubahan tanggal atau period trigger fetch ulang data analytics.

### 5.2 Kartu Metrik Ringkasan (Summary Cards)
8 metrik utama ditampilkan dalam kartu:
1. **Total Orders** — jumlah pesanan completed dalam rentang.
2. **Total Revenue** — total pendapatan dari order completed.
3. **Total Profit** — total keuntungan (revenue - cost).
4. **Total Cost (HPP)** — total harga pokok produksi.
5. **Profit Margin (%)** — `(profit / revenue) × 100`.
6. **Avg Order Value** — rata-rata nilai per pesanan.
7. **Today's Orders** — jumlah order completed hari ini.
8. **Today's Revenue** — pendapatan hari ini + indikator growth vs kemarin (panah hijau/merah + persentase).

### 5.3 Grafik Revenue & Profit (Line Chart)
- Line chart dengan dua garis: `Revenue` (biru) dan `Profit` (hijau).
- Sumbu X: tanggal berdasarkan period yang dipilih.
- Tooltip menampilkan nilai detail saat hover.
- Hanya menghitung order dengan status `completed`.

### 5.4 Grafik Volume Order (Bar Chart)
- Bar chart jumlah order per periode.
- Warna biru solid.

### 5.5 Analisis Profitabilitas Produk
- Tabel per varian produk menampilkan:
  - Nama produk + ukuran.
  - Harga jual.
  - HPP (cost price).
  - Profit amount.
  - Profit percentage dengan badge warna:
    - **Excellent** (hijau): margin tinggi.
    - **Good** (biru).
    - **Average** (kuning).
    - **Poor** (oranye).
    - **Loss** (merah): profit negatif.

### 5.6 Top Selling Products
- Daftar 5 produk terlaris berdasarkan revenue.
- Menampilkan nama produk, jumlah unit terjual, dan total revenue.

---

## 6. Admin — Orders (`/admin/orders`)

Halaman manajemen semua pesanan.

### 6.1 Filter & Pencarian
- **Filter Status**: dropdown All / Pending / Confirmed / Preparing / Ready / Completed / Cancelled.
- **Search**: cari berdasarkan nama pelanggan, nomor HP, atau nomor order (pencarian real-time dengan query ke backend).
- **Pagination**: 20 order per halaman, navigasi prev/next, menampilkan total order dan total halaman.

### 6.2 Tabel Order
Per baris menampilkan:
- Nomor order + waktu dibuat (format lokal ID).
- Nama pelanggan + nomor HP.
- Badge status berwarna (Pending=kuning, Confirmed=biru, Preparing=oranye, Ready=hijau, Completed=abu, Cancelled=merah).
- Total amount.
- Metode pembayaran (Cash/Transfer).
- Tombol aksi: Lihat Detail, Edit, Update Status, Cetak Struk, Hapus.

### 6.3 Modal Detail Order
- Membuka ringkasan lengkap pesanan:
  - Nomor order, status, waktu dibuat.
  - Data pelanggan (nama, HP, catatan).
  - Daftar item (nama produk, varian, qty, harga satuan, subtotal, catatan item).
  - Daftar biaya tambahan (jika ada).
  - Total amount.
  - Metode pembayaran + waktu pickup (jika diset).
- Tombol **"Lihat Resep"** per item — membuka modal resep untuk item tersebut (lihat 6.10).

### 6.4 Modal Update Status Order
- Dropdown status: Pending → Confirmed → Preparing → Ready → Completed / Cancelled.
- Input catatan pelanggan (opsional, dapat diubah).
- Dropdown metode pembayaran: Cash / Transfer.
- Input waktu pickup (datetime-local, opsional).
- Submit → `PUT /api/admin/orders` dengan data update.

### 6.5 Buat Order Manual
Tombol "Add Order" membuka modal form:
- **Data Pelanggan**: nama, no. HP, catatan (semua required kecuali catatan).
- **Status awal**: dropdown (default: pending).
- **Metode pembayaran**: Cash / Transfer.
- **Waktu pickup**: datetime-local (opsional).
- **Daftar Item**: form dinamis dengan baris per item:
  - Dropdown pilih produk (dari daftar coffees yang diambil dari API products).
  - Dropdown pilih varian (muncul setelah produk dipilih, harga otomatis terisi).
  - Input kuantitas.
  - Tombol hapus baris.
  - Tombol "+ Add Item" untuk menambah baris baru.
- **Biaya Tambahan**: form dinamis:
  - Input nama biaya (Fee Name).
  - Input nominal biaya.
  - Tombol hapus.
  - Tombol "+ Add Fee".
- **Total** dihitung otomatis: `SUM(item.price × qty) + SUM(fee.amount)`.
- Submit → `POST /api/admin/orders`.

### 6.6 Edit Order
- Tombol Edit per baris (tidak bisa edit order `completed`).
- Membuka form yang sama dengan Buat Order Manual tapi pre-filled dengan data order yang ada.
- Item-item di-pre-fill, begitu juga biaya tambahan.
- Saat submit: menghapus semua item lama dan memasukkan item baru (replace sepenuhnya), biaya tambahan di-replace, total di-recalculate.
- Submit → `PUT /api/admin/orders` dengan `orderId`.

### 6.7 Hapus Order
- Konfirmasi dialog browser (confirm).
- `DELETE /api/admin/orders?id=...`.

### 6.8 Cetak Struk (Receipt Modal)
Modal struk dengan format thermal printer (lebar 80mm):
- Header: nama toko (dari config).
- Garis separator.
- Nomor order + tanggal/waktu.
- Data pelanggan (nama, HP).
- Tabel item (nama, qty, harga).
- Biaya tambahan (jika ada).
- Total.
- Footer: metode pembayaran, status, waktu pickup (jika ada).

Dari modal struk tersedia 3 aksi ekspor:
1. **Print** (`🖨️`) — mencetak langsung ke printer (format thermal 80mm) via browser print dialog.
2. **Download PNG** (`🖼️`) — mengambil screenshot DOM struk dan menyimpan sebagai file `.png`.
3. **Download PDF** — mengkonversi screenshot ke PDF format thermal 80mm dan menyimpan sebagai `.pdf`.

### 6.9 Pagination
- Navigasi halaman prev (`<`) dan next (`>`).
- Menampilkan "Page X of Y" dan "Total: N orders".
- Reset ke halaman 1 saat filter/pencarian berubah.

### 6.10 Modal Resep Item
- Membuka popup resep untuk item produk tertentu.
- Fetch data dari `GET /api/admin/variants/[variantId]`.
- Menampilkan daftar bahan, kuantitas per bahan, biaya per bahan, dan total HPP.

---

## 7. Admin — Products (`/admin/products`)

Manajemen produk kopi.

### 7.1 Tabel Produk
Per baris menampilkan:
- Gambar thumbnail + nama + deskripsi (1 baris).
- Badge "Best Seller" jika aktif.
- Kategori produk (badge biru).
- **Daftar varian** per produk dengan:
  - Ikon centang hijau (tersedia) atau silang merah (tidak tersedia).
  - Nama ukuran varian (contoh: "250ml", "1 Liter").
  - Harga jual varian.
  - Toggle ketersediaan: tombol klik langsung "Available/Unavailable" tanpa buka modal.
  - Tombol resep (ikon chef hat) → redirect ke `/admin/recipes/[variantId]`.
- **HPP & Profitabilitas** per varian:
  - HPP (cost price dari kalkulasi resep).
  - Profit amount.
  - Profit margin (%) dengan warna sesuai nilai.
- Badge status keseluruhan produk (Available/Not Available).
- Tombol Edit dan Hapus.

### 7.2 Toggle Ketersediaan Varian (Inline)
- Klik tombol "Available" → set `available=false`, `stock=0`.
- Klik tombol "Unavailable" → set `available=true`, `stock=100`.
- Update real-time ke `PUT /api/admin/stock`.
- State di-update langsung di UI tanpa reload (optimistic update).

### 7.3 Tambah Produk Baru
Tombol "+ Add Product" membuka modal form dengan field:
- **Nama produk** (text, required).
- **Deskripsi** (textarea, required).
- **URL gambar** (text, required).
- **Kategori** (text, required — default "Coffee").
- **Best Seller** (checkbox).
- **Daftar Varian** (form dinamis):
  - Per varian: nama ukuran (size), harga jual (price), harga asli/coret (originalPrice), status ketersediaan (checkbox).
  - Tombol hapus varian (tidak bisa hapus jika hanya 1 varian).
  - Tombol "+ Add Variant" menambah baris varian baru.
  - Default: 2 varian sudah terisi (250ml @ Rp 13.000 dan 1 Liter @ Rp 50.000).
- Submit → `POST /api/admin/products`.

### 7.4 Edit Produk
- Klik ikon edit pada baris → buka modal yang sama tapi pre-filled.
- Semua field produk dan varian bisa diubah.
- Varian yang sudah ada diidentifikasi via `id`.
- Submit → `PUT /api/admin/products`.

### 7.5 Hapus Produk
- Klik ikon hapus → buka modal konfirmasi.
- Modal menampilkan nama produk yang akan dihapus.
- Konfirmasi → `DELETE /api/admin/products?id=...`.

### 7.6 Profil Admin (via Products Page)
Ada modal profil tersembunyi di halaman ini:
- Menampilkan email admin saat ini.
- Form ubah password: current password, new password, confirm password.
- Validasi: new password harus sama dengan confirm password.
- Submit → `PUT /api/admin/profile`.

---

## 8. Admin — Recipes (`/admin/recipes/[variantId]`)

Manajemen resep dan kalkulasi HPP per varian produk.

### 8.1 Header & Identitas
- Nama produk + ukuran varian sebagai judul halaman.
- Harga jual varian ditampilkan di kanan atas.
- Tombol "Back to Products" → kembali ke `/admin/products`.

### 8.2 Kartu Ringkasan HPP
4 kartu informatif (read-only, update otomatis saat resep berubah):
1. **HPP (Cost Price)** — total biaya dari semua bahan resep.
2. **Profit Amount** — selisih harga jual dikurangi HPP.
3. **Profit Margin (%)** — persentase keuntungan, berwarna hijau (positif) atau merah (negatif).
4. **Ingredients Count** — jumlah bahan dalam resep.

### 8.3 Tabel Bahan Resep
Kolom: Ingredient, Quantity, Unit Cost, Total Cost, Notes, Actions.

Per baris:
- Nama bahan.
- Kuantitas + satuan (contoh: "10 gram").
- Harga satuan bahan (dari master ingredients).
- Biaya total = kuantitas × harga satuan (dihitung otomatis oleh backend).
- Catatan (opsional, teks bebas).
- Tombol **Edit** (ikon pensil) → baris berubah menjadi input inline.
- Tombol **Hapus** (ikon sampah) → konfirmasi → hapus bahan dari resep.

### 8.4 Mode Edit Inline Bahan
Saat tombol Edit diklik:
- Kolom kuantitas berubah menjadi input angka (step=0.01).
- Kolom catatan berubah menjadi textarea.
- Tombol **Save** menggantikan tombol pensil → trigger `PUT /api/admin/recipe-ingredients/[id]`.
- Klik Save → data tersimpan, mode kembali ke read-only, data di-refresh.

### 8.5 Tambah Bahan ke Resep
Tombol "+ Add Ingredient" membuka panel tambah bahan:
- **Dropdown pilih bahan** — daftar dari master ingredients database.
- Saat bahan dipilih, menampilkan preview: unit, harga per unit, stok saat ini.
- **Input kuantitas** (angka, step=0.01).
- **Preview biaya** — dihitung real-time: `kuantitas × cost_per_unit` saat user mengisi quantity.
- **Input catatan** (opsional).
- Tombol **Add** → validasi (bahan harus dipilih, qty > 0) → simpan.
- Jika resep belum pernah dibuat untuk varian ini, resep baru dibuat otomatis terlebih dahulu sebelum bahan ditambahkan.
- Tombol **Cancel** → menutup panel.

### 8.6 Kalkulasi HPP Otomatis
- Setiap kali bahan ditambahkan, diubah, atau dihapus → `fetchVariantData()` dipanggil ulang.
- Backend menghitung ulang total HPP (`estimated_cost`) dan menyimpannya di tabel `recipes`.
- Backend juga update `cost_price`, `profit_amount`, `profit_percentage` di tabel `coffee_variants`.
- Kartu HPP di halaman ini serta kolom HPP di halaman Products otomatis ter-update.

---

## 9. Admin — Ingredients (`/admin/ingredients`)

Manajemen bahan baku / master ingredients.

### 9.1 Kartu Statistik (Summary Stats)
4 kartu di bagian atas:
1. **Total Ingredients** — total jumlah item bahan.
2. **Active** — bahan yang status `is_active = true`.
3. **Low Stock** — bahan yang `current_stock <= minimum_stock` dan `current_stock > 0`.
4. **Out of Stock** — bahan yang `current_stock <= 0`.

### 9.2 Filter & Pencarian
- Search bar: cari berdasarkan nama atau deskripsi bahan (client-side filtering).
- Filter kategori: dropdown berisi semua kategori bahan dari database.
- Filter status: All / Active / Inactive.
- Semua filter bekerja bersamaan (AND logic).

### 9.3 Tabel Ingredients
Kolom: Name, Category, Unit Price, Stock, Supplier, Status, Actions.

Per baris ditampilkan:
- Nama + deskripsi bahan.
- Kategori dengan badge berwarna sesuai warna kategori (warna didapat dari field `color` di tabel `ingredient_categories`).
- Harga per unit (contoh: "Rp 50 per gram") + info paket jika ada (lihat 9.6).
- Stok saat ini + minimum stok (warna merah jika habis, oranye jika low stock).
- Nama supplier.
- Badge status Active/Inactive.
- Tombol Edit dan Hapus.

### 9.4 Tambah Bahan Baru
Tombol "+ Add Ingredient" membuka modal form dengan field:
- **Nama bahan** (text, required).
- **Deskripsi** (text, opsional).
- **Satuan (Unit)**: dropdown — gram, ml, liter, kg, pcs, sachet, bungkus, lainnya.
- **Kategori**: dropdown berisi kategori dari database.
- **Harga per Unit** (number) — bisa diisi manual atau via Auto Calculate.
- **Supplier** (text, opsional).
- **Minimum Stock** (number) — batas stok minimum sebelum alert Low Stock.
- **Current Stock** (number) — stok awal.
- **Status Active**: checkbox (default: active).
- **Mode Auto Calculate Cost** (toggle checkbox):
  - Jika diaktifkan, muncul dua field tambahan:
    - **Package Size** — ukuran per paket (contoh: 1000 untuk 1kg).
    - **Package Price** — harga per paket (contoh: Rp 50.000).
  - **Auto Calculate Cost**: saat Package Size dan Package Price diisi, `cost_per_unit` dihitung otomatis = `package_price / package_size` (dibulatkan 2 desimal) dan langsung mengisi field Harga per Unit.
  - Kalkulasi berjalan real-time setiap Package Size atau Package Price berubah (selama toggle aktif).

### 9.5 Edit Bahan
- Klik ikon edit → buka modal yang sama tapi pre-filled.
- Auto Calculate toggle otomatis aktif jika bahan memiliki data `package_size` dan `package_price`.
- Submit → `PUT /api/admin/ingredients/[id]`.

### 9.6 Tampilan Info Paket di Tabel
Jika bahan memiliki `package_size` dan `package_price`, di bawah harga per unit ditampilkan:
`📦 {package_size}{unit} @ {package_price}` (warna biru kecil).

### 9.7 Hapus Bahan
- Konfirmasi dialog browser.
- `DELETE /api/admin/ingredients/[id]`.

### 9.8 Kategori Bahan (`/api/admin/ingredients/categories`)
- Endpoint terpisah untuk mendapatkan daftar kategori.
- Setiap kategori punya: `id`, `name`, `description`, `color` (warna hex untuk badge).

---

## 10. Admin — Reports (`/admin/reports`)

Laporan penjualan dengan berbagai visualisasi.

### 10.1 Filter Tanggal
- **Preset dropdown**: Today, Yesterday, Last 7 days, Last 30 days, This month, Last month, Custom range.
- **Custom range**: muncul dua input date saat pilih "Custom range".
- Setiap perubahan preset/date otomatis trigger fetch data laporan.
- Tombol **Refresh** (ikon bulat) untuk fetch ulang manual.

### 10.2 Kartu Metrik Utama
4 kartu:
1. **Total Revenue** — total pendapatan dalam rentang.
2. **Total Orders** — jumlah semua order (semua status).
3. **Total Customers** — jumlah pelanggan unik (berdasarkan nomor HP unik).
4. **Avg. Order Value** — rata-rata nilai per order.

### 10.3 Tabel Daily Sales
- Menampilkan per tanggal: jumlah order dan revenue.
- Format tanggal: "3 Apr" (singkat lokal ID).

### 10.4 Order Status Breakdown
- Tabel/list per status: nama status, jumlah order, persentase.

### 10.5 Payment Method Breakdown
- Per metode: Cash vs Transfer.
- Jumlah order, total revenue, dan persentase dari total.

### 10.6 Hourly Sales Pattern
- Data per jam dalam sehari (0-23).
- Jumlah order dan revenue per jam.

### 10.7 Top Products
- 5 produk terlaris berdasarkan revenue.
- Per produk: nama, jumlah unit, total revenue.

### 10.8 Export ke CSV
- Tombol "Export CSV" (hijau).
- Kirim `POST /api/admin/reports/export` dengan `{ startDate, endDate, format: 'csv' }`.
- Backend menghasilkan file CSV dengan kolom:
  `order_id`, `order_number`, `order_date`, `customer_name`, `customer_phone`, `product_name`, `variant_size`, `quantity`, `unit_price`, `subtotal`, `order_total`, `payment_method`, `status`, `notes`.
- File langsung di-download oleh browser dengan nama `sales-report-[start]-to-[end].csv`.

---

## 11. Admin — Config (`/admin/config`)

Konfigurasi toko yang mempengaruhi tampilan publik.

### 11.1 Informasi Toko
- **Nama Toko** (`store_name`) — ditampilkan di hero section halaman publik.
- **Simbol Mata Uang** (`currency`) — ditampilkan sebelum setiap harga di halaman publik (contoh: "Rp").

### 11.2 Informasi Kontak
- **Nomor WhatsApp Admin** (`admin_whatsapp`) — nomor tujuan pengiriman pesan order dari pelanggan via WhatsApp.

### 11.3 Lokasi Pengambilan
- **Alamat** (`pickup_address`) — ditampilkan di halaman checkout publik.
- **Koordinat** (`pickup_coordinates`) — untuk data referensi (tidak ditampilkan ke user saat ini).
- **Google Maps Link** (`pickup_map_link`) — URL yang dibuka saat pelanggan klik "Buka di Google Maps" di checkout.

### 11.4 Simpan Konfigurasi
- Satu tombol "Save Configuration" untuk semua field.
- Submit → `PUT /api/admin/config`.
- Pesan sukses/error ditampilkan di atas form.

---

## 12. Admin — Profile (`/admin/profile`)

Manajemen akun admin.

### 12.1 Kartu Informasi Profil (Read-only)
Menampilkan (tidak bisa diedit dari kartu ini):
- Admin ID.
- Email saat ini.
- Tanggal akun dibuat.
- Tanggal terakhir diupdate.

### 12.2 Form Update Email
- Input **New Email Address** (type=email, required, pre-filled dengan email saat ini).
- Input **Current Password** dengan toggle tampilkan/sembunyikan.
- Validasi: current password harus benar di backend.
- Submit → `PUT /api/admin/profile` dengan `{ action: 'update_email', email, currentPassword }`.
- Pesan sukses/error ditampilkan.

### 12.3 Form Update Password
- Input **Current Password** (dengan toggle tampilkan/sembunyikan).
- Input **New Password** (dengan toggle tampilkan/sembunyikan).
- Input **Confirm New Password** (dengan toggle tampilkan/sembunyikan).
- **Validasi client-side**:
  - New password harus sama dengan confirm password (cek sebelum submit).
  - New password minimal 8 karakter.
- Submit → `PUT /api/admin/profile` dengan `{ action: 'update_password', currentPassword, newPassword }`.
- Setelah berhasil, semua field password dikosongkan.

---

## 13. Navigasi Admin (Sidebar)

### 13.1 Struktur Sidebar
Sidebar tetap (`fixed`) di kiri layar. Menu item:
1. **Dashboard** → `/admin/dashboard`
2. **Orders** → `/admin/orders`
3. **Products** → `/admin/products`
4. **Ingredients** → `/admin/ingredients`
5. **Configuration** → `/admin/config`
6. **Sales Reports** → `/admin/reports`
7. **Profile** → `/admin/profile`
8. **Logout** (tombol di bawah, border atas) → `POST /api/admin/logout` → redirect ke `/admin/login`

### 13.2 Active State
- Menu item yang sesuai dengan URL saat ini ditandai dengan background biru muda dan teks biru.

### 13.3 Responsif Mobile
- Di layar kecil (< lg), sidebar tersembunyi di luar layar.
- Tombol hamburger menu di header mobile untuk membuka sidebar.
- Overlay gelap muncul di belakang sidebar saat terbuka.
- Klik overlay atau tombol `X` di sidebar menutup sidebar.

---

## 14. Sistem Autentikasi Admin

### 14.1 Mekanisme Session
- Login menghasilkan `admin_session` cookie (base64 dari `adminId:timestamp`).
- Setiap endpoint admin melakukan `verifyAdminSession()`:
  - Ambil cookie dari request.
  - Decode base64 dan ambil `adminId`.
  - Jika tidak ada cookie atau decode gagal → return `null` → response `401 Unauthorized`.
- Cookie bersifat `httpOnly` (tidak bisa diakses JavaScript), `SameSite=strict`.
- Durasi cookie: 24 jam.

### 14.2 Redirect 401
- Setiap halaman admin, saat mendapat response status 401 dari API → `router.push('/admin/login')`.

### 14.3 Logout
- `POST /api/admin/logout` → menghapus cookie `admin_session` → response sukses.
- Frontend redirect ke `/admin/login`.

---

## 15. Alur Data & Relasi Antar Fitur

```
Ingredients (master bahan)
       │
       ▼
   Recipes (resep per varian)
       │
       │ kalkulasi HPP → update cost_price di coffee_variants
       ▼
   Products (coffees + coffee_variants)
       │                        │
       │ tampil di menu publik   │ admin toggle availability
       ▼                        ▼
   Public Menu (/)         Products Page
       │
       ▼
   Add to Cart (localStorage)
       │
       ▼
   Checkout (/checkout)
       │
       ├── POST /api/orders → database orders + order_items
       └── Redirect ke WhatsApp admin
              │
              ▼
         Admin Orders Page
              │
              ├── Update status (Pending → Confirmed → Preparing → Ready → Completed)
              ├── Edit order (ubah item, biaya tambahan, catatan)
              ├── Cetak / Download struk
              └── Lihat resep item
              │
              ▼
         Analytics & Reports
              (hanya order status "completed" dihitung di analytics)
```

---

## Appendix: Status Order & Transisi

| Status | Warna | Keterangan |
|--------|-------|------------|
| `pending` | Kuning | Order baru masuk dari pelanggan |
| `confirmed` | Biru | Order dikonfirmasi admin |
| `preparing` | Oranye | Order sedang dibuat |
| `ready` | Hijau | Order siap diambil |
| `completed` | Abu-abu | Order sudah diambil / selesai |
| `cancelled` | Merah | Order dibatalkan |

> Hanya order `completed` yang masuk ke kalkulasi analytics dan dashboard.

---

## Appendix: Validasi Nomor HP (Public Order)

Backend `/api/orders` (POST) melakukan validasi:
- Strip semua karakter non-digit.
- Panjang digit harus antara 10–15 karakter.
- Jika tidak valid → response 400.

---

## Appendix: Format Nomor Order

- Auto-generated oleh database (diasumsikan oleh trigger/function Supabase).
- Format tidak ditentukan di frontend, diterima apa adanya dari response backend.
- Ditampilkan di: struk, pesan WhatsApp, tabel orders, modal detail.
