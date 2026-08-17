# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Pengguna utama adalah peserta lomba roket, pembimbing tim, dan hobi roket. Mereka memakai simulator di desktop dan mobile web untuk menyiapkan, mengevaluasi, dan mendokumentasikan misi roket.

## Product Purpose

Simulator Roket Misi membantu pengguna menjalankan alur misi roket dari briefing, perancangan, pre-launch, launch, debrief, Monte Carlo, compare, hingga ekspor teknis.

## Positioning

Produk ini berbeda dari kalkulator roket biasa karena menggabungkan alur misi naratif, live estimate/status, Monte Carlo, compare, dan ekspor teknis dalam satu pengalaman mission-control.

## Operating Context

Pengguna mengatur target apogee, parameter roket, checklist pre-launch, melihat simulasi launch dan chart, membaca debrief, menjalankan Monte Carlo, membandingkan desain, menyimpan desain, dan mengekspor PNG/CSV/PDF.

## Capabilities and Constraints

Pertahankan physics, export logic, localStorage, worker, dan alur mission. Pertahankan flow Launch → Debrief → Monte Carlo → Compare → Back. Pertahankan tombol export dan kompatibilitas Chart.js.

## Brand Commitments

Pertahankan tema mission-control, terminologi aerospace/dashboard, dan pelabelan Indonesia yang sudah ada. Visual direction terkonfirmasi: modern minimalis putih, liquid glass iPhone-like, gradasi hitam/abu-abu halus, chart neon/glow di tema terang, bersih dan tidak ramai.

## Evidence on Hand

PRD: `Docs/PRD.md`. Implementasi UI: `index.html`, `style.css`, `ui/*.js`. Test fisika: `physics/test.simulation.js`.

## Product Principles

- Alur misi tetap jelas dan tidak terputus.
- Data penerbangan harus lebih mudah dipindai daripada dekorasi visual.
- Setiap kontrol harus tetap familiar, responsif, dan aksesibel.
- Analitik dan ekspor adalah bagian inti dari siklus desain.

## Accessibility & Inclusion

Pertahankan responsive layout, keyboard focus, contrast yang cukup, dan kontrol form native yang dapat digunakan di desktop maupun mobile.
