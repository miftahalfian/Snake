# Snake – Game Arkade Klasik

[![Mainkan di itch.io](https://img.shields.io/badge/Mainkan%20di%20itch.io-FA5C5C?style=for-the-badge&logo=itchdotio&logoColor=white)](https://miftahalfian.itch.io/snake)

Makan apel, tumbuh makin panjang, dan pecahkan rekor skormu!

Nikmati permainan Snake klasik yang sederhana dan bikin ketagihan. Setiap kali makan apel, ularmu makin panjang dan bergerak makin cepat. Rencanakan setiap belokan, hindari dinding, dan jangan sampai menggigit ekormu sendiri!

**Berapa lama kamu bisa bertahan?**

## 🍎 Fitur

- Permainan Snake klasik dengan tampilan modern
- Gerakan mulus dan animasi lucu
- Kecepatan bertambah setiap kali ular makan apel
- Rekor skor pribadi tersimpan otomatis
- Bisa dimainkan di komputer dan ponsel

## Video

[![Tonton video Snake di YouTube](https://img.youtube.com/vi/aEugwUFStQ8/hqdefault.jpg)](https://www.youtube.com/watch?v=aEugwUFStQ8)

[▶ Tonton di YouTube](https://www.youtube.com/watch?v=aEugwUFStQ8)

## Cara bermain

Ular menghadap ke kanan saat permainan dimulai. Pilih arah kanan, atas, atau bawah untuk mulai bergerak.

- **Keyboard** — Gunakan tombol panah ← ↑ → ↓ untuk mengarahkan ular.
- **Ponsel** — Usap layar ke arah yang dituju.

Ular tidak bisa langsung berbalik arah. Untuk berbalik dari kanan ke kiri, belok dulu ke atas atau ke bawah.

Setiap apel menambah **1 poin** dan meningkatkan kecepatan ular sebesar 5% dari kecepatan awal.

Jika ular menabrak dinding atau tubuhnya sendiri, pilih **Replay** untuk bermain lagi. Skor tertinggi tersimpan di perangkat atau browser yang digunakan.

## Menjalankan proyek

Game ini dibuat dengan **Cocos Creator 3.8.0** dan **TypeScript**.

1. Unduh repositori ini dengan Git.

   ```sh
   git clone https://github.com/miftahalfian/Snake.git
   ```

2. Buka Cocos Dashboard, pilih **Import**, lalu pilih folder `Snake` yang berisi `package.json`.
3. Buka proyek dengan Cocos Creator 3.8.0.
4. Di panel **Assets**, buka [Game.scene](assets/scenes/Game.scene), lalu klik tombol **Play** untuk menjalankan pratinjau.

Logika gerakan, tabrakan, dan skor ada di [Game.ts](assets/scripts/Game.ts). Untuk mengubah kecepatan awal, pilih node dengan komponen `Game` di scene dan ubah nilai `initialSpeed` di **Inspector**.
