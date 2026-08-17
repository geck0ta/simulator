


# Simulator Roket Misi

**Mission-Driven Rocket Flight Simulator**

- **Versi:** v1.0
- **Status:** Draft — Perencanaan
- **Tanggal:** 8 Agustus 2026
- **Target Rilis:** Fase 1 — Q3 2026
- **Konteks:** Kompetisi roket berbasis NASA / Engineering Design Process

---

# 1. Ringkasan Eksekutif

Simulator Roket Misi adalah aplikasi simulasi penerbangan roket berbasis web yang dirancang sebagai alur cerita misi, bukan sekadar kalkulator.

Pengguna menjalani perjalanan dari:

```text
Mission Briefing
      ↓
Rancang Roket
      ↓
Peluncuran
      ↓
Analisis Hasil
      ↓
Iterasi Desain
````

Seluruh proses dirancang menjadi satu pengalaman yang kohesif.

Produk ini ditargetkan untuk peserta kompetisi roket berbasis standar NASA, di mana kemampuan mendemonstrasikan **Engineering Design Process (EDP)** yang iteratif dan berbasis data menjadi salah satu kriteria penilaian utama.

---

# 2. Tujuan Produk

## 2.1 Tujuan Utama

1. Menyediakan simulator penerbangan roket yang akurat secara fisika dengan antarmuka naratif berbasis misi.
2. Memudahkan peserta lomba mendokumentasikan proses desain iteratif sesuai standar NASA EDP.
3. Menghasilkan laporan teknis yang siap diekspor untuk kebutuhan kompetisi.

## 2.2 Metrik Keberhasilan

1. Pengguna dapat menyelesaikan satu siklus misi:
   `Briefing → Launch → Debrief`

   dalam waktu `< 10 menit`.

2. Simulasi fisika menghasilkan apogee dengan akurasi `≥ 90%` terhadap data aktual roket uji.

3. Laporan teknis yang diekspor memenuhi format standar kompetisi tanpa penyuntingan manual.

---

# 3. Target Pengguna

## 3.1 Pengguna Primer

Peserta kompetisi roket SMA/mahasiswa (usia 15–22).

## 3.2 Pengguna Sekunder

* Pembimbing tim
* Juri teknis kompetisi

## 3.3 Konteks Penggunaan

* Desain pra-kompetisi
* Presentasi kepada juri
* Dokumentasi Engineering Design Process (EDP)

## 3.4 Perangkat

* Desktop — utama
* Tablet — sekunder

## 3.5 Koneksi

Online — simulasi berjalan di browser.

---

# 4. Arsitektur Fitur

Produk dibagi dalam 4 fase pengembangan.

Fase 1 mencakup alur inti misi. Fase berikutnya menambahkan kemampuan analitik, manajemen desain, dan ekspor.

---

# FASE 1 — Alur Inti Misi

## 4.1 Misi Awal (Mission Briefing)

Halaman pembuka yang berfungsi sebagai briefing misi.

Pengguna disambut dengan nuansa mission control dan diberikan konteks tujuan misi sebelum mulai merancang roket.

### Subfitur

#### 4.1.1 Sasaran Misi

**Deskripsi:**

Pengguna menetapkan target ketinggian dan kriteria keberhasilan misi.

Contoh:

* Apogee 300 m
* Recovery sukses

**Prioritas:** P0

**Status:** Direncanakan

#### 4.1.2 Mulai Misi

**Deskripsi:**

Tombol CTA yang memulai sesi simulasi baru dan mengarahkan ke Rocket Builder.

**Prioritas:** P0

**Status:** Direncanakan

#### 4.1.3 Suasana Kontrol Misi

**Deskripsi:**

UI bertema mission control:

* Dark interface
* Terminologi penerbangan
* Countdown aesthetic

**Prioritas:** P1

**Status:** Direncanakan

---

## 4.2 Rancang Roket (Rocket Builder)

Tahap perancangan roket secara bertahap.

Setiap parameter yang diubah langsung menghasilkan estimasi penerbangan secara instan sebagai umpan balik desain.

### Subfitur

#### 4.2.1 Motor Roket

**Deskripsi:**

Input:

* Thrust (N)
* Burn time (s)
* Total impulse (Ns)

Mendukung preset motor standar:

* Estes
* AeroTech

**Prioritas:** P0

**Status:** Direncanakan

#### 4.2.2 Badan Roket

**Deskripsi:**

Input:

* Massa kering (g)
* Diameter (mm)
* Panjang (mm)
* Drag coefficient (Cd)

**Prioritas:** P0

**Status:** Direncanakan

#### 4.2.3 Sistem Pemulihan

**Deskripsi:**

Input:

* Diameter parasut (cm)
* Cd parasut
* Delay deployment dari apogee (s)

**Prioritas:** P0

**Status:** Direncanakan

#### 4.2.4 Live Feedback Estimasi

**Deskripsi:**

Estimasi berikut diperbarui secara real-time ketika parameter berubah:

* Apogee
* Kecepatan maksimum
* Waktu terbang

**Prioritas:** P0

**Status:** Direncanakan

---

## 4.3 Pra-peluncuran (Pre-Launch Check)

Ringkasan seluruh parameter yang telah dikonfigurasi, disajikan dalam format checklist.

Tahap ini membangun tensi naratif sebelum peluncuran.

### Subfitur

#### 4.3.1 Ringkasan Parameter

**Deskripsi:**

Menampilkan semua nilai yang telah diinput:

* Motor
* Massa
* Dimensi
* Recovery

**Prioritas:** P0

**Status:** Direncanakan

#### 4.3.2 Status Kesiapan

**Deskripsi:**

Indikator GO/NO-GO per kategori parameter.

Mencegah launch jika ada parameter kritis yang kosong.

**Prioritas:** P0

**Status:** Direncanakan

#### 4.3.3 Checklist Pra-peluncuran

**Deskripsi:**

List item bergaya checklist astronot.

Setiap item dapat ditandai secara manual sebelum launch.

**Prioritas:** P1

**Status:** Direncanakan

---

## 4.4 Simulasi Peluncuran

Klimaks pengalaman.

Animasi roket lepas landas secara real-time, disinkronkan dengan grafik kinematika yang berjalan bersamaan.

Setiap fase penerbangan diberi label dan anotasi waktu.

### Subfitur

#### 4.4.1 Animasi Lepas Landas

**Deskripsi:**

Visualisasi roket bergerak naik secara real-time.

Kecepatan animasi proporsional terhadap simulasi fisika.

**Prioritas:** P0

**Status:** Direncanakan

#### 4.4.2 Grafik Penerbangan

**Deskripsi:**

Tiga grafik paralel:

* Altitude vs waktu
* Velocity vs waktu
* Acceleration vs waktu

**Prioritas:** P0

**Status:** Direncanakan

#### 4.4.3 Fase Penerbangan

**Deskripsi:**

Label otomatis:

```text
Powered Ascent
      ↓
Burnout
      ↓
Coast
      ↓
Apogee
      ↓
Chute Deploy
      ↓
Descent
      ↓
Touchdown
```

**Prioritas:** P0

**Status:** Direncanakan

#### 4.4.4 Label Waktu & Nilai

**Deskripsi:**

Anotasi pada titik-titik krusial:

* `t_burnout`
* `t_apogee`
* `t_deploy`
* `t_landing`

Masing-masing menampilkan:

* Altitude
* Velocity

**Prioritas:** P1

**Status:** Direncanakan

---

## 4.5 Debrief Misi

Analisis lengkap pasca-pendaratan.

Pengguna melihat semua metrik kinerja roket, membandingkannya dengan target misi awal, dan dapat meninjau ulang seluruh grafik penerbangan.

### Subfitur

#### 4.5.1 Ringkasan Hasil Misi

**Deskripsi:**

Kartu metrik:

* Apogee (m)
* Kecepatan maksimum (m/s)
* Kecepatan landing (m/s)
* Total flight time (s)

**Prioritas:** P0

**Status:** Direncanakan

#### 4.5.2 Status Misi vs Target

**Deskripsi:**

Perbandingan visual hasil aktual vs target yang ditetapkan di Misi Awal.

Badge:

* SUKSES
* GAGAL

untuk setiap kriteria.

**Prioritas:** P0

**Status:** Direncanakan

#### 4.5.3 Tinjauan Grafik Penerbangan

**Deskripsi:**

Grafik interaktif dari seluruh penerbangan.

Pengguna dapat:

* Zoom
* Hover data point
* Membuat anotasi manual

**Prioritas:** P1

**Status:** Direncanakan

---

# FASE 2 — Analitik Lanjutan

## 4.6 Iterasi Lanjutan

Fitur-fitur tingkat lanjut yang mendukung Engineering Design Process berbasis data.

Fitur ini menjadi pembeda utama simulator dari kalkulator biasa dan relevan langsung dengan kriteria penilaian NASA.

### Subfitur

#### 4.6.1 Monte Carlo Simulation

**Deskripsi:**

Menjalankan `N` simulasi dengan variasi parameter acak.

Default:

```text
N = 500
```

Output berupa distribusi apogee dalam bentuk histogram probabilistik.

**Prioritas:** P0

**Status:** Direncanakan

#### 4.6.2 Mode Perbandingan Desain

**Deskripsi:**

Menampilkan dua atau lebih desain roket secara side-by-side.

Menyediakan grafik overlay untuk membandingkan trajectory.

**Prioritas:** P1

**Status:** Direncanakan

#### 4.6.3 Engineering Design Loop

**Deskripsi:**

Alur siklus eksplisit:

```text
Debrief
   ↓
Identifikasi Masalah
   ↓
Kembali ke Builder
   ↓
Parameter Sebelumnya Di-preload
   ↓
Simulasi Ulang
```

**Prioritas:** P0

**Status:** Direncanakan

---

# FASE 3 — Manajemen Desain

## 4.7 Perpustakaan Desain

Manajemen sesi dan desain roket.

Pengguna dapat:

* Menyimpan konfigurasi roket
* Memuat kembali desain
* Memulai desain baru dari awal

### Subfitur

#### 4.7.1 Simpan Desain

**Deskripsi:**

Menyimpan seluruh parameter roket dan hasil simulasi ke:

* Penyimpanan lokal browser
* File JSON

**Prioritas:** P0

**Status:** Direncanakan

#### 4.7.2 Buka Desain

**Deskripsi:**

Memuat konfigurasi roket yang tersimpan.

Semua parameter otomatis di-preload ke Rocket Builder.

**Prioritas:** P0

**Status:** Direncanakan

#### 4.7.3 Desain Baru

**Deskripsi:**

Reset semua parameter ke nilai default dan memulai misi baru dari Briefing.

**Prioritas:** P0

**Status:** Direncanakan

---

# FASE 4 — Ekspor & Pelaporan

## 4.8 Ekspor Hasil Misi

Menghasilkan dokumen dan data yang siap digunakan dalam laporan teknis kompetisi.

Format ekspor disesuaikan dengan kebutuhan dokumentasi EDP standar NASA.

### Subfitur

#### 4.8.1 Unduh Grafik

**Deskripsi:**

Ekspor semua grafik penerbangan:

* Altitude
* Velocity
* Acceleration

Format:

* PNG
* SVG

Dengan resolusi tinggi.

**Prioritas:** P0

**Status:** Direncanakan

#### 4.8.2 Unduh Ringkasan

**Deskripsi:**

Ekspor ringkasan metrik dalam format CSV.

Cocok untuk tabel di laporan teknis.

**Prioritas:** P0

**Status:** Direncanakan

#### 4.8.3 Laporan Teknis Lomba

**Deskripsi:**

Ekspor PDF satu halaman yang mencakup:

* Parameter desain
* Grafik penerbangan
* Metrik hasil
* Status misi vs target

**Prioritas:** P1

**Status:** Direncanakan

---

# 5. Model Fisika & Asumsi Simulasi

Simulasi menggunakan model fisika satu dimensi pada sumbu vertikal dengan integrasi numerik metode Euler.

## 5.1 Persamaan Gerak

```text
F_net = F_thrust − F_drag − W = m·a
```

## 5.2 Drag Force

```text
F_drag = ½ × ρ × v² × Cd × A
```

Keterangan:

```text
A = luas penampang badan roket
```

## 5.3 Densitas Udara

```text
ρ = 1.225 kg/m³
```

Asumsi berlaku untuk ketinggian rendah `< 1000 m`.

## 5.4 Massa Propelan

Massa propelan berkurang secara linear selama burn time.

Massa akhir:

```text
massa akhir = massa kering
```

## 5.5 Fase Coast

Selama fase coast:

```text
Thrust = 0
```

Hanya drag dan gravitasi yang bekerja.

## 5.6 Deployment Parasut

Deployment dipicu pada:

```text
t = t_apogee + delay
```

Setelah deployment:

```text
Cd_chute
A_chute
```

menggantikan:

```text
Cd_body
```

## 5.7 Integrasi Numerik

Metode:

```text
Euler Method
```

Timestep:

```text
dt = 0.01 s
```

## 5.8 Gravitasi

```text
g = 9.81 m/s²
```

---

# 6. Persyaratan Teknis

## 6.1 Platform

1. Web app berbasis browser — tidak memerlukan instalasi.
2. Kompatibel dengan:

   * Chrome
   * Firefox
   * Safari
3. Browser yang didukung adalah versi 2 tahun terakhir.
4. Responsif untuk:

   * Desktop ≥ 1024px
   * Tablet ≥ 768px

## 6.2 Performa

1. Simulasi fisika dengan 1000 iterasi selesai dalam `< 500 ms`.
2. Animasi launch berjalan pada `≥ 30 FPS`.
3. Live feedback estimasi di Rocket Builder memperbarui hasil dalam `< 100 ms` setelah input berubah.

## 6.3 Penyimpanan

1. Fase 3 menggunakan `localStorage` browser dan tidak memerlukan akun.
2. Ekspor file langsung ke direktori unduhan pengguna.
3. Format ekspor:

   * CSV
   * PNG
   * PDF

---

# 7. Kriteria Keluar Per Fase

## Fase 1

**Kriteria keluar:**

Pengguna dapat menyelesaikan satu siklus misi penuh:

```text
Briefing
   ↓
Launch
   ↓
Debrief
```

tanpa error kritis.

**Prioritas:** P0

**Target:** Q3 2026

---

## Fase 2

**Kriteria keluar:**

1. Monte Carlo simulation menghasilkan distribusi apogee yang konsisten.
2. Design comparison mode dapat menampilkan ≥ 2 desain.

**Prioritas:** P1

**Target:** Q4 2026

---

## Fase 3

**Kriteria keluar:**

Simpan/buka desain berfungsi di antara sesi browser yang berbeda.

**Prioritas:** P1

**Target:** Q4 2026

---

## Fase 4

**Kriteria keluar:**

PDF laporan teknis yang diekspor dapat langsung dilampirkan ke dokumen kompetisi tanpa modifikasi.

**Prioritas:** P2

**Target:** Q1 2027

---

# 8. Open Questions

1. Apakah model fisika perlu diperluas ke 2 dimensi (drift angin) untuk kompetisi outdoor?
2. Format PDF laporan teknis: apakah perlu menyesuaikan template per kompetisi (NASA SLI, ESERO, dst)?
3. Autentikasi pengguna: apakah perpustakaan desain perlu disinkronkan ke cloud, atau cukup lokal?
4. Monte Carlo: berapa nilai N iterasi yang optimal — keseimbangan antara akurasi statistik dan performa browser?
5. Apakah perlu mode offline (PWA) untuk penggunaan saat kompetisi tanpa koneksi internet?

---

# Document Status

**Simulator Roket Misi — PRD v1.0**

**Status:** Draft — belum final

**Tanggal:** 8 Agustus 2026

```

