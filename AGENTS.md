# AGENTS.md

## Aturan Git (WAJIB)

- **Jangan pernah melakukan `git commit` atau `git push` tanpa perintah eksplisit dari user di pesan saat itu.**
- Ini juga berlaku untuk `git commit --amend`, `git push --force*`, `git rebase`, `git reset`, `git cherry-pick`, atau operasi lain yang mengubah history/remote.
- Membuat, mengedit, dan menghapus file boleh dilakukan tanpa izin tambahan; perubahan dibiarkan di working tree sampai user menyuruh commit/push.
- Saat user menyuruh commit: pakai **pesan commit dalam bahasa Inggris**. Saat user menyuruh push: konfirmasi branch tujuan dan lakukan push hanya ke branch tersebut.
- Remote aktif: `https://github.com/athaa14/AkuAnakNelayan.git`. Branch kerja utama saat ini: `wowok`.

## Konteks Proyek

- AkuAnakNelayan: marketplace hasil laut Pangandaran, HTML + Tailwind CSS CDN + Vanilla JS + PHP 8 native + MySQL.
- **Tidak memakai Docker/FrankenPHP.** Jalankan lokal dengan `php -S 127.0.0.1:8000 router.php` dan MySQL (Laragon/host atau MySQL managed). Skema & seed: `database/schema.sql`, `database/seed.php`, `database/seed-data.json`, `database/seed.sql`.
- `.env`, `.env.prod`, `.env.local` berisi rahasia dan **tidak boleh masuk Git** (lihat `.gitignore`). Gunakan `.env.example` sebagai acuan.
- Semua data persisten di MySQL; browser tidak memakai LocalStorage atau data dummy sebagai fallback. `sessionStorage` hanya dipakai untuk pesan flash UI sekali pakai.
- Teks "simulasi"/"demonstrasi" sudah dihapus dari UI, konten, dan dokumentasi — jangan menambahkannya kembali.
