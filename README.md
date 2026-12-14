# Sistem Peminjaman Alat Kampus

Aplikasi Flask + SQLite untuk katalog alat, pencatatan pinjaman, pengembalian, dan ringkasan aktivitas. Katalog berisi delapan alat seed dan diisi idempoten saat aplikasi mulai.

## Teknologi dan struktur

- Python 3.12, Flask, SQLite, Jinja, Bootstrap 5
- `app.py`: routes, database, transaksi, health/version/metrics
- `templates/`: dashboard, katalog, pencatatan, aktivitas
- `static/style.css`: tampilan responsif
- `tests/`: integration tests
- `Dockerfile`, `docker-compose.yml`: container dan volume persisten

## Akun administrator dan keamanan

Mahasiswa tidak memiliki akun. Sebelum menjalankan aplikasi, atur `SECRET_KEY` dengan nilai acak panjang, `ADMIN_USERNAME`, dan `ADMIN_PASSWORD` pada `.env`. Password hanya disimpan sebagai hash Werkzeug di tabel `admins`; akun awal dibuat sekali dan konfigurasi berikutnya tidak mengganti password yang tersimpan. Untuk mengganti password, jalankan `python scripts/set_admin_password.py admin`; skrip meminta password tanpa menampilkannya, memeriksa panjang minimal 12 karakter, lalu menyimpan hash. Atur `DATABASE_PATH` terlebih dahulu jika memakai database di lokasi khusus. Aktifkan `SESSION_COOKIE_SECURE=true` saat memakai HTTPS. Formulir POST dilindungi token CSRF.

## Menjalankan lokal

1. Buat virtual environment: `python -m venv .venv`
2. Aktifkan: Windows PowerShell `.venv\Scripts\Activate.ps1`; macOS/Linux `source .venv/bin/activate`
3. Pasang dependensi: `pip install -r requirements.txt`
4. Salin konfigurasi contoh: `Copy-Item .env.example .env` (PowerShell) atau `cp .env.example .env`, lalu isi `SECRET_KEY` (misalnya hasil `python -c "import secrets; print(secrets.token_urlsafe(48))"`), `ADMIN_USERNAME`, dan `ADMIN_PASSWORD` sebelum menjalankan aplikasi, baik lokal maupun Docker
5. Jalankan: `python app.py`
6. Buka http://localhost:5000

SQLite default lokal berada di `instance/borrowings.sqlite3`. Untuk mengubahnya, set `DATABASE_PATH`. Aplikasi membaca `.env` di folder proyek tanpa mengganti environment variable yang sudah disetel. Gunakan secret acak untuk `SECRET_KEY`.

## Docker

Jalankan `docker compose up --build -d`, lalu buka http://localhost:5000. Database disimpan pada named volume `app-data`, sehingga tetap ada setelah container dibuat ulang. Hapus volume hanya jika memang ingin menghapus data: `docker compose down -v`.

Untuk mengubah password pada container, jalankan `docker compose exec web python scripts/set_admin_password.py admin`. Untuk environment lokal terpisah, gunakan project name dan file env berbeda, misalnya `docker compose -p campus-staging --env-file .env.staging up -d` dan `docker compose -p campus-production --env-file .env.production up -d`. Atur PORT yang berbeda (misalnya 5001 dan 5002); Docker Compose membuat volume berbeda per project.

## Pengujian

Jalankan `python -m pytest -q`. Tes mencakup login, proteksi halaman dan CSRF, transaksi sukses, stok tidak cukup, pengembalian satu kali, migrasi/persistensi SQLite, endpoint monitoring, dan smoke transaction.

## Halaman dan endpoint

Login admin: `/login`; dashboard: `/`; katalog: `/tools`; form pinjaman: `/borrow`; riwayat: `/activity`; detail transaksi: `/activity/<id>`. Logout tersedia pada navigasi. Seluruh halaman operasional memerlukan login.

- `/health`: proses hidup
- `/ready`: koneksi database siap
- `/version`: APP_VERSION dan GIT_COMMIT
- `/metrics`: jumlah request bisnis, error 5xx, success rate, dan P95 rolling 1000 request bisnis. 4xx tidak dihitung sebagai error layanan. P95 memakai nearest-rank; denominator success rate adalah semua request bisnis yang tercatat dalam proses tersebut.

Request ID dikirim pada header `X-Request-ID` dan log JSON memuat request_id, route, status, dan durasi. Metrik dan log adalah in-memory/stdout per proses; gunakan pengumpul eksternal bila memerlukan retensi lintas restart atau agregasi multi-worker.

## Backup dan restore

Pastikan aplikasi berhenti menulis atau gunakan SQLite backup API. Untuk Compose:

```sh
docker compose exec -T web python -c "import sqlite3; src=sqlite3.connect('/data/borrowings.sqlite3'); dst=sqlite3.connect('/tmp/backup.sqlite3'); src.backup(dst); dst.close(); src.close()"
docker cp "$(docker compose ps -q web):/tmp/backup.sqlite3" ./backup.sqlite3
```

Restore dilakukan pada salinan environment: hentikan layanan, salin backup ke volume data pada lokasi `/data/borrowings.sqlite3`, lalu mulai kembali dan verifikasi `/ready` serta halaman aktivitas. Simpan salinan sebelum restore.

## Release dan deployment

Pull request menjalankan pytest dan build image. Tag versi menerbitkan image ke GHCR dengan tag versi dan commit, lalu workflow staging menarik image immutable berdasarkan digest, menjalankan smoke checks, dan meneruskan digest yang sama ke production. Production menggunakan GitHub Environment bernama `production`; atur required reviewers di pengaturan repository agar promosi memerlukan persetujuan. Lihat [RUNBOOK.md](RUNBOOK.md) untuk label runner, secrets, rollback, dan backup/restore.

Deployment memerlukan runner Linux self-hosted dengan Docker Compose v2 dan label `campus-staging` atau `campus-production`. Runner menyimpan volume SQLite persisten secara terpisah menurut project Compose. Workflow dan skrip telah disiapkan, tetapi deployment nyata belum dijalankan dari workspace ini.

Versi aplikasi default `1.1.0`; set `APP_VERSION` dan `GIT_COMMIT` saat build/deploy. Hindari migrasi skema destruktif agar rollback aman.

Lihat [RUNBOOK.md](RUNBOOK.md) untuk prosedur operasional.


## Rencana versi

- `v1.0.0`: katalog, transaksi pinjam-kembali, dashboard, SQLite persisten, monitoring dan CI.
- `v1.1.0`: autentikasi admin, perlindungan CSRF, program studi/keperluan, serta detail transaksi.

Nomor versi yang berjalan tetap dibaca dari `APP_VERSION` dan dilaporkan oleh `/version`; atur nilainya sesuai tag image saat merilis.
