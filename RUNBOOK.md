# Runbook Operasional

Prosedur ini adalah panduan untuk environment demo. Uji di salinan staging sebelum menjalankan pada target production demo.

## Release

1. Siapkan GitHub Environments bernama `staging` dan `production`. Pasang required reviewers pada `production` agar promosi menunggu persetujuan.
2. Daftarkan self-hosted runner Linux Docker yang persisten dengan label `campus-staging` dan `campus-production`; gunakan host/volume terpisah dan port yang tidak bentrok. Batasi izin membuat tag `v*` kepada release maintainers.
3. Tambahkan environment secrets `APP_SECRET_KEY` (minimal 32 karakter), `ADMIN_USERNAME`, dan `ADMIN_PASSWORD` (minimal 12 karakter) pada kedua environment.
4. Buat tag semantik seperti `v1.1.0`. CI menjalankan tes dan build, menerbitkan image bertag versi serta commit, kemudian staging menarik image berdasarkan digest.
5. Workflow menguji `/health`, `/ready`, dan `/version` di staging. Jika sukses, job production menunggu persetujuan GitHub Environment lalu mempromosikan digest yang sama.
6. Catat commit SHA, digest, waktu deploy, hasil smoke test, dan durasi recreate.

`scripts/deploy-compose.sh` memisahkan project dan volume berdasarkan target (`alat-kampus-staging` / `alat-kampus-production`) serta menyimpan image sukses terakhir di state directory runner. Jika smoke check gagal, ia mengembalikan image sebelumnya. Untuk rollback manual, jalankan `scripts/rollback-compose.sh` pada runner target setelah GHCR login, dengan environment secrets yang sama dan `APP_VERSION` versi sebelumnya.

## Rollback versi aplikasi

1. Identifikasi digest terakhir yang diketahui baik.
2. Catat versi saat ini, lalu set image ke digest sebelumnya.
3. Recreate layanan melalui job/skrip deploy.
4. Verifikasi `/ready`, `/version`, dan transaksi bisnis pinjam-kembali.
5. Catat waktu deteksi, tindakan, durasi pemulihan, dan hasil. Restart image yang sama bukan rollback versi.

Skema tabel hanya memakai migrasi tambah-kolom yang mempertahankan baris lama. Jangan menghapus volume saat rollback.

## Backup dan restore data

1. Buat backup konsisten SQLite memakai backup API seperti perintah di README.
2. Simpan salinan terpisah dan catat waktu serta ukuran file.
3. Uji restore pada environment uji, bukan langsung menimpa data aktif.
4. Verifikasi jumlah record alat, riwayat, `/ready`, dan transaksi baca/tulis.
5. Catat hasil sebelum/sesudah. Rollback image dan restore database adalah prosedur berbeda.

## Troubleshooting

- `/health` gagal: proses/container tidak merespons; periksa status container dan log.
- `/health` berhasil, `/ready` gagal: periksa mount volume, izin tulis user container, dan path DATABASE_PATH.
- Stok tidak berubah: cari request ID pada log, cek status transaksi, lalu jangan ulangi transaksi sebelum memeriksa database.
- Container restart dan data hilang: pastikan volume Compose yang sama terpasang; jangan memakai `down -v`.
- Error 5xx/latency: periksa `/metrics` dan log JSON. Metrik aplikasi bersifat in-memory per proses dan reset saat proses restart.

## Drill yang masih perlu dijalankan per environment

Buktikan CI menolak tes gagal, fault 503 terkontrol khusus staging, persetujuan production, rollback image, backup/restore pada salinan, serta persistensi setelah recreate container. Lampirkan waktu, versi/digest, bukti sebelum-sesudah, dan postmortem singkat. Workflow dan skrip sudah disiapkan, tetapi belum dijalankan karena akses repo, environments, runner, dan host belum tersambung pada workspace ini.
