import type { Audit } from "@/lib/contract/types";

/** Written for this app. The business, the people and the addresses do not exist. */
export const freelanceText = `PERJANJIAN JASA PEMBUATAN SITUS WEB

Pada hari Rabu, tanggal 13 Januari 2027, yang bertanda tangan di bawah ini:

1. CV Rasa Nusantara Boga (contoh), berkedudukan di Bandung, diwakili oleh Maya Anggraini, selanjutnya disebut Klien.

2. Bagas Nugroho, pengembang web lepas, beralamat di Surabaya, selanjutnya disebut Pengembang.

Kedua belah pihak sepakat mengadakan perjanjian jasa dengan ketentuan sebagai berikut:

PASAL 1
RUANG LINGKUP PEKERJAAN

Pengembang membuat situs web toko daring untuk Klien yang terdiri atas halaman utama, katalog produk, keranjang belanja, pembayaran, dan halaman pengelola, sesuai daftar fitur pada Lampiran 1.

PASAL 2
WAKTU PENGERJAAN

Pekerjaan diselesaikan dalam 45 (empat puluh lima) hari kalender sejak Klien menyerahkan seluruh bahan yang diperlukan.

PASAL 3
BIAYA DAN PEMBAYARAN

(1) Biaya pekerjaan adalah Rp18.000.000 (delapan belas juta rupiah).

(2) Pembayaran dilakukan satu kali setelah seluruh pekerjaan selesai dan Klien merasa puas dengan hasilnya.

PASAL 4
REVISI

Pengembang wajib mengerjakan semua permintaan revisi dan penambahan dari Klien tanpa batas jumlah dan tanpa biaya tambahan sampai Klien menyatakan cukup.

PASAL 5
KETERLAMBATAN

Setiap hari keterlambatan dikenakan denda sebesar 2% (dua persen) dari biaya pekerjaan, yang dipotong langsung dari pembayaran.

PASAL 6
HAK CIPTA

Seluruh hak cipta atas hasil pekerjaan, termasuk kode sumber dan komponen yang telah dibuat Pengembang sebelum perjanjian ini, beralih kepada Klien sejak pekerjaan dimulai.

PASAL 7
PEMBATALAN

Klien dapat membatalkan pekerjaan kapan saja. Dalam hal pembatalan, Pengembang tidak berhak menuntut pembayaran atas pekerjaan yang telah dilakukan.

PASAL 8
GARANSI

Pengembang memperbaiki kesalahan program yang ditemukan dalam 30 (tiga puluh) hari setelah serah terima tanpa biaya. Garansi tidak mencakup penambahan fitur baru.

PASAL 9
TANGGUNG JAWAB

Pengembang bertanggung jawab atas seluruh kerugian Klien, baik langsung maupun tidak langsung, termasuk kehilangan keuntungan, tanpa batas jumlah.

PASAL 10
KERAHASIAAN

Kedua belah pihak menjaga kerahasiaan data dan informasi usaha pihak lainnya selama 2 (dua) tahun setelah perjanjian berakhir.

PASAL 11
PENYELESAIAN PERSELISIHAN

Perselisihan diselesaikan secara musyawarah. Apabila tidak tercapai mufakat, kedua belah pihak memilih Pengadilan Negeri Bandung.

Demikian perjanjian ini dibuat dalam rangkap 2 (dua) yang mempunyai kekuatan hukum yang sama.

Klien: Maya Anggraini

Pengembang: Bagas Nugroho
`;

export const freelanceAudit: Audit = {
  source: "SAMPLE",
  summary: "Anda baru dibayar kalau Klien “merasa puas”, padahal revisinya tanpa batas, hak cipta sudah berpindah sejak hari pertama, dan pembatalan tidak dibayar. Hampir semua risikonya ada di pihak Anda.",
  findings: [
    { clause: "c1", risk: "FAIR", excerpt: "sesuai daftar fitur pada Lampiran 1", headline: "Lingkup kerjanya tertulis", plain: "Pastikan Lampiran 1 benar-benar ada dan rinci. Itulah pegangan Anda saat membedakan revisi dan fitur baru.", basis: [{ law: "BW", article: "Pasal 1320", says: "Sahnya persetujuan memerlukan, antara lain, suatu hal tertentu." }] },
    { clause: "c2", risk: "FAIR", excerpt: "sejak Klien menyerahkan seluruh bahan yang diperlukan", headline: "Waktu dihitung setelah bahan lengkap", plain: "Hitungan 45 hari baru berjalan setelah bahan dari Klien lengkap. Catat tanggal penyerahannya lewat pesan tertulis.", basis: [] },
    {
      clause: "c3",
      risk: "HIGH_RISK",
      excerpt: "setelah seluruh pekerjaan selesai dan Klien merasa puas dengan hasilnya",
      headline: "Dibayar hanya jika Klien “merasa puas”",
      plain: "Rasa puas tidak bisa diukur, dan tidak ada uang muka maupun termin. Ganti dengan pembayaran bertahap, misalnya 40% di awal, 30% saat uji coba, dan 30% saat serah terima.",
      basis: [
        { law: "BW", article: "Pasal 1256", says: "Perikatan batal jika pelaksanaannya semata-mata bergantung pada kemauan orang yang terikat." },
        { law: "BW", article: "Pasal 1338 ayat (3)", says: "Persetujuan harus dilaksanakan dengan itikad baik." },
      ],
    },
    {
      clause: "c4",
      risk: "HIGH_RISK",
      excerpt: "semua permintaan revisi dan penambahan dari Klien tanpa batas jumlah dan tanpa biaya tambahan",
      headline: "Revisi tanpa batas, termasuk fitur baru",
      plain: "Kata “penambahan” membuat fitur baru pun gratis, dan pembayaran tertunda selama revisi belum selesai. Batasi, misalnya, dua putaran revisi dan tarif untuk selebihnya.",
      basis: [{ law: "BW", article: "Pasal 1338 ayat (3)", says: "Persetujuan harus dilaksanakan dengan itikad baik." }],
    },
    {
      clause: "c5",
      risk: "CAUTION",
      excerpt: "denda sebesar 2% (dua persen) dari biaya pekerjaan",
      headline: "Denda harian tanpa batas atas",
      plain: "Dengan 2% sehari, terlambat 50 hari menghapus seluruh bayaran Anda. Minta batas atas, misalnya 5%, dan kecualikan keterlambatan yang disebabkan Klien.",
      basis: [
        { law: "BW", article: "Pasal 1307", says: "Hukuman dimaksudkan sebagai pengganti kerugian yang diderita." },
        { law: "BW", article: "Pasal 1309", says: "Hakim dapat mengubah hukuman jika sebagian perikatan sudah dilaksanakan." },
      ],
    },
    {
      clause: "c6",
      risk: "HIGH_RISK",
      excerpt: "termasuk kode sumber dan komponen yang telah dibuat Pengembang sebelum perjanjian ini, beralih kepada Klien sejak pekerjaan dimulai",
      headline: "Hak cipta berpindah sebelum Anda dibayar",
      plain: "Komponen lama yang Anda pakai di banyak proyek juga ikut berpindah. Minta hak cipta beralih setelah pelunasan, dan komponen lama cukup dilisensikan.",
      basis: [
        { law: "UU28", article: "Pasal 36", says: "Hak cipta atas karya pesanan ada pada pembuatnya, kecuali diperjanjikan lain." },
        { law: "UU28", article: "Pasal 16 ayat (2)", says: "Hak ekonomi dapat dialihkan melalui perjanjian tertulis." },
      ],
    },
    {
      clause: "c7",
      risk: "HIGH_RISK",
      excerpt: "Pengembang tidak berhak menuntut pembayaran atas pekerjaan yang telah dilakukan",
      headline: "Dibatalkan berarti Anda bekerja gratis",
      plain: "Klien boleh membatalkan, tetapi pekerjaan yang sudah berjalan harus dibayar. Minta pembayaran sesuai tahap yang selesai.",
      basis: [{ law: "BW", article: "Pasal 1611", says: "Pemberi tugas boleh memutuskan pemborongan asal mengganti sepenuhnya biaya yang sudah dikeluarkan dan keuntungan yang hilang." }],
    },
    { clause: "c8", risk: "FAIR", excerpt: "Garansi tidak mencakup penambahan fitur baru.", headline: "Garansinya wajar", plain: "Terbatas 30 hari dan hanya untuk kesalahan program.", basis: [] },
    {
      clause: "c9",
      risk: "CAUTION",
      excerpt: "baik langsung maupun tidak langsung, termasuk kehilangan keuntungan, tanpa batas jumlah",
      headline: "Tanggung jawab tanpa batas",
      plain: "Nilai proyeknya Rp18 juta, tetapi kerugian yang bisa ditagihkan tidak terbatas. Batasi sebesar biaya yang sudah dibayar.",
      basis: [
        { law: "BW", article: "Pasal 1247", says: "Ganti rugi terbatas pada kerugian yang dapat diduga saat perikatan dibuat, kecuali ada tipu daya." },
        { law: "BW", article: "Pasal 1248", says: "Ganti rugi hanya mencakup akibat langsung dari tidak dipenuhinya perikatan." },
      ],
    },
    { clause: "c10", risk: "FAIR", excerpt: "Kedua belah pihak menjaga kerahasiaan data", headline: "Kerahasiaan berlaku dua arah", plain: "Kewajibannya sama untuk kedua pihak dan ada batas waktunya.", basis: [] },
    { clause: "c11", risk: "FAIR", excerpt: "kedua belah pihak memilih Pengadilan Negeri Bandung", headline: "Sengketa di kota Klien", plain: "Pilihan ini lazim, tetapi Anda tinggal di Surabaya. Jika bisa, minta pengadilan di kota Anda.", basis: [] },
  ],
};
