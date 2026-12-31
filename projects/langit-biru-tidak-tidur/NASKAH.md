# Naskah & VO — "Kenapa langit biru?" + "Tidak tidur 3 hari?" (60 detik, 9:16)

Visual: dunia 3D Three.js (r149) digerakkan satu timeline GSAP, overlay UI HTML.
VO: ElevenLabs, suara **Rianabuibrahim** (voice_id KuBgBE9An5Sli4iQkCeQ, model eleven_v4), 50,4 dtk mentah, ditata per frasa lewat `vo-segments.json`.
File: `assets/audio/vo-langit-biru-tidak-tidur-60s.mp3` (sudah diberi jeda antarbagian, 60 detik).

| Waktu | Visual | VO |
| --- | --- | --- |
| 00:00–05:2 | Tanda "?" emas 3D berputar (Three.js), chip SAINS 1 MENIT, dua kartu pertanyaan, timer 60 detik |
| 06:0–08:2 | Judul **01 · Kenapa langit biru?** | Pertama: kenapa langit biru? |
| 08:5–12:8 | Matahari 3D bercahaya, sinar putih menembus prisma kaca 3D lalu terurai jadi 7 warna pelangi | Cahaya matahari sebenarnya putih, campuran semua warna pelangi. |
| 13:2–17:9 | Bumi 3D (awan + atmosfer bercahaya) naik, molekul udara 3D melayang, kamera mendekat ke satu molekul yang ditabrak sinar | Saat masuk ke atmosfer, cahaya menabrak molekul udara yang sangat kecil. |
| 18:3–24:6 | Kartu gelombang biru (pendek) vs merah (panjang); biru menyebar ke segala arah, merah lurus; langit mulai membiru | Warna biru punya gelombang pendek, jadi ia dihamburkan ke segala arah, jauh lebih banyak daripada merah. |
| 24:9–26:8 | Kartu **HAMBURAN RAYLEIGH** — biru terhambur ±6× lebih banyak dari merah | Namanya hamburan Rayleigh. |
| 27:1–31:0 | Langit biru penuh, bola mata 3D, aliran cahaya biru masuk ke mata; kamera menembus pupil | Ke mana pun kamu menatap, biru itulah yang sampai ke matamu. |
| 31:0–36:0 | Kamar 3D bergaya clay (lampu meja bayangan lembut, jendela malam, jam, kalender); judul **Tidak tidur 3 hari?**; tokoh di depan laptop + baterai | Kedua: apa yang terjadi kalau kamu tidak tidur tiga hari? |
| 36:2–40:0 | HARI 1 · baterai 66% · chip "Fokus ↓", "Emosi meledak", wajah marah bergetar | Hari pertama, fokus menurun dan emosi gampang meledak. |
| 40:5–45:7 | HARI 2 · baterai 33% · mata berat, kantung mata; layar gelap sesaat (tidur mikro) | Hari kedua, otak mulai tidur mikro, tertidur beberapa detik tanpa kamu sadari. |
| 46:2–52:3 | HARI 3 · baterai 8% berkedip · bentuk warna-warni melayang, wajah goyang & blur · chip Halusinasi / Sulit mikir / Imun ↓ | Hari ketiga, kamu bisa berhalusinasi, sulit berpikir jernih, dan daya tahan tubuh anjlok. |
| 52:4–60:0 | Kamera terbang keluar jendela; layar terbelah siang/malam dengan matahari & bulan 3D; ikon kasur + Zzz | Jadi, nikmati langit birunya, tapi jangan lupa tidur, ya! |

## Cara render ulang

```bash
node projects/langit-biru-tidak-tidur/render.mjs
```

Pratinjau di browser: jalankan server statis dari root repo (misalnya `python3 -m http.server`), buka
`/projects/langit-biru-tidak-tidur/index.html`, lalu klik layar untuk memutar dengan audio.
