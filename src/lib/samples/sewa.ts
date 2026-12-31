import type { Audit } from "@/lib/contract/types";

/** Written for this app. The people and the addresses do not exist. */
export const sewaText = `PERJANJIAN SEWA RUKO DAN KAMAR KOS TAHUNAN

Pada hari Senin, tanggal 1 Februari 2027, di Yogyakarta, yang bertanda tangan di bawah ini:

1. Hartono Wibisana, pemilik bangunan, beralamat di Kota Yogyakarta, selanjutnya disebut Pemilik.

2. Laras Kinanti, pelaku usaha, beralamat di Kabupaten Bantul, selanjutnya disebut Penyewa.

Kedua belah pihak sepakat mengadakan perjanjian sewa dengan ketentuan sebagai berikut:

PASAL 1
OBJEK SEWA

Pemilik menyewakan kepada Penyewa satu unit ruko dua lantai di Jalan Contoh Nomor 12, Yogyakarta. Lantai satu dipakai untuk usaha dan lantai dua untuk tempat tinggal berupa dua kamar kos.

PASAL 2
JANGKA WAKTU

Sewa berlaku selama 1 (satu) tahun, sejak 1 Februari 2027 sampai dengan 31 Januari 2028, dan dapat diperpanjang dengan kesepakatan tertulis kedua belah pihak.

PASAL 3
HARGA SEWA

Harga sewa adalah Rp36.000.000 (tiga puluh enam juta rupiah) untuk satu tahun, dibayar lunas pada saat perjanjian ini ditandatangani dengan bukti kuitansi.

PASAL 4
UANG JAMINAN

Penyewa menyerahkan uang jaminan sebesar Rp5.000.000 (lima juta rupiah). Uang jaminan dikembalikan setelah masa sewa berakhir apabila menurut penilaian Pemilik tidak terdapat kerusakan.

PASAL 5
PERUBAHAN HARGA

Pemilik berhak menaikkan harga sewa sewaktu-waktu selama masa sewa berjalan. Penyewa wajib membayar selisihnya paling lambat 7 (tujuh) hari sejak diberitahukan.

PASAL 6
PERAWATAN DAN PERBAIKAN

Seluruh biaya perawatan dan perbaikan bangunan, termasuk atap, dinding, saluran air, dan instalasi listrik, menjadi tanggungan Penyewa.

PASAL 7
HAK MASUK PEMILIK

Pemilik atau wakilnya berhak memasuki bangunan setiap saat tanpa pemberitahuan terlebih dahulu kepada Penyewa.

PASAL 8
PENGAKHIRAN OLEH PEMILIK

Pemilik dapat mengakhiri perjanjian ini kapan saja dengan pemberitahuan 3 (tiga) hari sebelumnya. Harga sewa yang telah dibayarkan tidak dapat dikembalikan dengan alasan apa pun.

PASAL 9
PENJUALAN BANGUNAN

Apabila bangunan dijual kepada pihak lain, perjanjian ini berakhir dengan sendirinya sejak tanggal penjualan.

PASAL 10
LISTRIK, AIR, DAN KEBERSIHAN

Penyewa membayar tagihan listrik, air, dan iuran kebersihan sesuai pemakaian selama masa sewa. Tagihan sebelum masa sewa menjadi tanggungan Pemilik.

PASAL 11
PENYELESAIAN PERSELISIHAN

Perselisihan diselesaikan secara musyawarah. Apabila tidak tercapai mufakat, kedua belah pihak memilih Pengadilan Negeri Yogyakarta.

Demikian perjanjian ini dibuat dalam rangkap 2 (dua) yang mempunyai kekuatan hukum yang sama.

Pemilik: Hartono Wibisana

Penyewa: Laras Kinanti
`;

export const sewaAudit: Audit = {
  source: "SAMPLE",
  summary: "Anda membayar lunas setahun di muka, tetapi Pemilik boleh menaikkan harga di tengah jalan, masuk kapan saja, dan mengakhiri sewa dalam 3 hari tanpa mengembalikan uang. Tiga hal itu perlu diubah sebelum uang berpindah tangan.",
  findings: [
    { clause: "c1", risk: "FAIR", excerpt: "satu unit ruko dua lantai di Jalan Contoh Nomor 12, Yogyakarta", headline: "Objek dan kegunaannya jelas", plain: "Alamat dan pemakaian tiap lantai disebut. Lampirkan foto kondisi bangunan saat serah terima agar tidak ada perdebatan di akhir.", basis: [{ law: "BW", article: "Pasal 1548", says: "Sewa-menyewa memberikan kenikmatan suatu barang selama waktu tertentu dengan pembayaran harga." }] },
    { clause: "c2", risk: "FAIR", excerpt: "sejak 1 Februari 2027 sampai dengan 31 Januari 2028", headline: "Masa sewanya pasti", plain: "Tanggalnya jelas, dan perpanjangan perlu kesepakatan tertulis kedua pihak.", basis: [{ law: "BW", article: "Pasal 1570", says: "Sewa yang dibuat tertulis berakhir demi hukum setelah waktu yang ditentukan lewat." }] },
    { clause: "c3", risk: "FAIR", excerpt: "dibayar lunas pada saat perjanjian ini ditandatangani dengan bukti kuitansi", headline: "Harga dan bukti bayar disebut", plain: "Harga tertulis dan ada kuitansi. Karena dibayar penuh di muka, Pasal 5 dan Pasal 8 kontrak ini menjadi makin penting.", basis: [{ law: "BW", article: "Pasal 1338", says: "Persetujuan yang dibuat secara sah mengikat seperti undang-undang bagi yang membuatnya." }] },
    {
      clause: "c4",
      risk: "CAUTION",
      excerpt: "Uang jaminan dikembalikan setelah masa sewa berakhir apabila menurut penilaian Pemilik tidak terdapat kerusakan.",
      headline: "Tidak ada batas waktu pengembalian deposit",
      plain: "“Setelah masa sewa berakhir” bisa berarti kapan saja, dan Pemilik menilai sendiri kerusakannya. Minta tanggal pasti, misalnya 14 hari, dengan rincian untuk setiap potongan. Kami tidak menemukan undang-undang yang mengatur tenggat deposit, jadi kontrak inilah pegangan Anda.",
      basis: [{ law: "BW", article: "Pasal 1338 ayat (3)", says: "Persetujuan harus dilaksanakan dengan itikad baik." }],
    },
    {
      clause: "c5",
      risk: "HIGH_RISK",
      excerpt: "Pemilik berhak menaikkan harga sewa sewaktu-waktu selama masa sewa berjalan.",
      headline: "Harga bisa naik setelah Anda bayar lunas",
      plain: "Harga yang sudah disepakati tidak ada artinya jika satu pihak boleh mengubahnya sendiri. Kenaikan seharusnya hanya berlaku untuk perpanjangan.",
      basis: [{ law: "BW", article: "Pasal 1338 ayat (2)", says: "Persetujuan tidak dapat ditarik kembali selain dengan kesepakatan kedua belah pihak." }],
    },
    {
      clause: "c6",
      risk: "CAUTION",
      excerpt: "termasuk atap, dinding, saluran air, dan instalasi listrik, menjadi tanggungan Penyewa",
      headline: "Perbaikan besar dibebankan kepada Anda",
      plain: "Wajarnya penyewa menanggung perawatan harian, sedangkan perbaikan bangunan ditanggung pemilik. Pisahkan keduanya di kontrak.",
      basis: [{ law: "BW", article: "Pasal 1551", says: "Selama masa sewa, pihak yang menyewakan melakukan perbaikan yang perlu, kecuali yang menjadi kewajiban penyewa." }],
    },
    {
      clause: "c7",
      risk: "HIGH_RISK",
      excerpt: "berhak memasuki bangunan setiap saat tanpa pemberitahuan terlebih dahulu",
      headline: "Pemilik boleh masuk kapan saja",
      plain: "Lantai dua adalah tempat tinggal. Minta pemberitahuan paling lambat 24 jam sebelumnya dan pada jam yang disepakati, kecuali keadaan darurat.",
      basis: [{ law: "BW", article: "Pasal 1550", says: "Pihak yang menyewakan wajib memberi penyewa kenikmatan yang tenteram atas barang sewa selama masa sewa." }],
    },
    {
      clause: "c8",
      risk: "HIGH_RISK",
      excerpt: "Harga sewa yang telah dibayarkan tidak dapat dikembalikan dengan alasan apa pun.",
      headline: "Sewa bisa diputus dalam 3 hari dan uang Anda hangus",
      plain: "Anda bisa kehilangan tempat usaha sekaligus sisa uang sewa tanpa berbuat salah. Minta pengembalian sisa sewa secara proporsional dan pemberitahuan paling sedikit 3 bulan.",
      basis: [
        { law: "BW", article: "Pasal 1338 ayat (2)", says: "Persetujuan tidak dapat ditarik kembali selain dengan kesepakatan kedua belah pihak." },
        { law: "BW", article: "Pasal 1266", says: "Pembatalan karena satu pihak tidak memenuhi kewajiban harus dimintakan kepada pengadilan." },
      ],
    },
    {
      clause: "c9",
      risk: "CAUTION",
      excerpt: "perjanjian ini berakhir dengan sendirinya sejak tanggal penjualan",
      headline: "Bangunan dijual, sewa ikut berakhir",
      plain: "Tanpa kalimat ini, sewa Anda tetap berjalan meski pemiliknya berganti. Minta dihapus, atau tambahkan ganti rugi dan pengembalian sisa sewa.",
      basis: [{ law: "BW", article: "Pasal 1576", says: "Penjualan barang sewa tidak memutuskan sewa yang dibuat sebelumnya, kecuali diperjanjikan." }],
    },
    { clause: "c10", risk: "FAIR", excerpt: "Tagihan sebelum masa sewa menjadi tanggungan Pemilik.", headline: "Pembagian tagihannya adil", plain: "Anda hanya membayar pemakaian sendiri. Foto angka meteran listrik dan air pada hari pertama.", basis: [] },
    { clause: "c11", risk: "FAIR", excerpt: "Perselisihan diselesaikan secara musyawarah.", headline: "Jalur sengketanya lazim", plain: "Musyawarah dulu, lalu pengadilan negeri di kota tempat bangunan berada.", basis: [] },
  ],
};
