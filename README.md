# Simulator Roket Misi

Simulator penerbangan roket berbasis browser dengan alur Mission Briefing → Rocket Builder → Pre-launch → Launch → Debrief.

## Menjalankan

ES modules dan Service Worker membutuhkan HTTP server. Dari folder project:

```powershell
node server.js
```

Buka `http://localhost:8080`. Jangan membuka `index.html` langsung lewat `file://`.

## Fitur

- Simulasi 1D vertikal dengan integrasi Euler `dt=0.01s`
- Drag, gravitasi, massa propelan, deployment parasut
- Real thrust curve interpolation dari data .eng (Estes A8-3, B6-4, C6-5, D12-5, AeroTech F24)
- ISA atmospheric model untuk densitas udara dinamis per ketinggian
- Live apogee estimate, target band, dan status TOO LOW/NOMINAL/TOO HIGH
- Countdown, animasi roket, grafik altitude/velocity/acceleration, playhead, event annotations
- Debrief dengan count-up metrics dan Engineering Design Loop
- Monte Carlo 500 simulasi via Web Worker
- Simpan, load, reset, dan Design Library berbasis localStorage
- Compare hingga 5 desain
- Export PNG, Excel-compatible CSV, dan print-to-PDF
- PWA cache-first untuk asset lokal dan network-first fallback untuk CDN

## Testing

```powershell
node physics/test.simulation.js
```

Test mencakup validasi parameter, simulasi, estimate, Monte Carlo, thrust curve, dan recovery.

## Struktur

```text
index.html
style.css
main.js
physics/
  simulation.js
  test.simulation.js
ui/
  briefing.js
  builder.js
  prelaunch.js
  launch.js
  debrief.js
  compare.js
  library.js
utils/
  export.js
workers/
  montecarlo.worker.js
manifest.webmanifest
sw.js
server.js
```

## Limitasi

- Model fisika hanya 1D vertikal; angin dan drift belum dimodelkan.
- CD_CORRECTION = 1.08 adalah estimasi empiris, belum dikalibrasi terhadap data penerbangan spesifik.
- Akurasi terhadap data penerbangan nyata belum dikalibrasi.
- PWA membutuhkan satu kunjungan online pertama agar asset CDN ter-cache.
- Chart.js dan annotation plugin dimuat dari CDN.
