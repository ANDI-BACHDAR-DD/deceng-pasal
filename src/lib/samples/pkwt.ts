import type { Audit } from "@/lib/contract/types";

/** Written for this app. The company, the people and the addresses do not exist. */
export const pkwtText = `PERJANJIAN KERJA WAKTU TERTENTU

Nomor: 014/PKWT/HRD/I/2027

Pada hari Senin, tanggal 4 Januari 2027, di Jakarta, yang bertanda tangan di bawah ini:

1. PT Langkah Cepat Digital (contoh), berkedudukan di Jakarta Selatan, dalam hal ini diwakili oleh Raka Prasetya selaku Kepala Sumber Daya Manusia, selanjutnya disebut Perusahaan.

2. Dimas Aryaputra, beralamat di Sleman, Daerah Istimewa Yogyakarta, selanjutnya disebut Karyawan.

Kedua belah pihak sepakat mengadakan perjanjian kerja dengan ketentuan sebagai berikut:

PASAL 1
JANGKA WAKTU

Perjanjian ini berlaku selama 12 (dua belas) bulan, terhitung sejak 4 Januari 2027 sampai dengan 3 Januari 2028, untuk penyelesaian proyek pengembangan aplikasi pembayaran milik Perusahaan.

PASAL 2
JABATAN DAN PENEMPATAN

(1) Karyawan dipekerjakan sebagai Staf Dukungan Pelanggan dengan lokasi kerja di Jakarta Selatan.

(2) Perusahaan berhak sewaktu-waktu mengubah jabatan, tugas, dan lokasi kerja Karyawan ke seluruh wilayah Indonesia tanpa memerlukan persetujuan Karyawan.

PASAL 3
MASA PERCOBAAN

Karyawan menjalani masa percobaan selama 3 (tiga) bulan pertama. Selama masa percobaan Perusahaan dapat mengakhiri perjanjian ini kapan saja tanpa kewajiban apa pun.

PASAL 4
UPAH

(1) Karyawan menerima upah pokok sebesar Rp5.800.000 dan tunjangan tetap sebesar Rp700.000 setiap bulan.

(2) Upah dibayarkan melalui transfer bank paling lambat tanggal 28 setiap bulan.

PASAL 5
WAKTU KERJA DAN LEMBUR

(1) Waktu kerja adalah 8 (delapan) jam sehari dan 40 (empat puluh) jam seminggu, dari Senin sampai Jumat.

(2) Karyawan bersedia bekerja melebihi waktu kerja sesuai kebutuhan Perusahaan. Seluruh kerja lembur dianggap sudah termasuk dalam upah pokok dan tidak dibayarkan terpisah.

PASAL 6
JAMINAN DOKUMEN

Selama perjanjian ini berlaku, Karyawan menyerahkan ijazah asli pendidikan terakhir kepada Perusahaan sebagai jaminan. Ijazah dikembalikan setelah seluruh kewajiban Karyawan dinyatakan selesai oleh Perusahaan.

PASAL 7
PENGAKHIRAN DAN PENALTI

(1) Apabila Karyawan mengundurkan diri sebelum perjanjian berakhir, Karyawan wajib membayar penalti sebesar Rp25.000.000 (dua puluh lima juta rupiah) secara tunai, ditambah ganti rugi sebesar upah sampai berakhirnya jangka waktu perjanjian.

(2) Perusahaan dapat mengakhiri perjanjian ini sebelum waktunya dengan pemberitahuan 7 (tujuh) hari sebelumnya, tanpa kewajiban membayar ganti rugi.

PASAL 8
UANG KOMPENSASI

Pada akhir perjanjian, Perusahaan dapat memberikan uang kompensasi yang besarnya ditentukan sesuai kebijakan Perusahaan.

PASAL 9
CUTI DAN JAMINAN SOSIAL

(1) Karyawan berhak atas cuti tahunan 12 (dua belas) hari kerja setelah bekerja 12 (dua belas) bulan terus-menerus.

(2) Perusahaan mengikutsertakan Karyawan dalam program BPJS Kesehatan dan BPJS Ketenagakerjaan sejak hari pertama bekerja.

PASAL 10
LARANGAN BEKERJA DI TEMPAT LAIN

Selama 24 (dua puluh empat) bulan setelah perjanjian berakhir, Karyawan dilarang bekerja pada perusahaan teknologi mana pun di Indonesia tanpa izin tertulis dari Perusahaan.

PASAL 11
PENYELESAIAN PERSELISIHAN

Perselisihan diselesaikan dahulu melalui perundingan kedua belah pihak. Apabila tidak tercapai kesepakatan, perselisihan diselesaikan sesuai peraturan perundang-undangan di bidang penyelesaian perselisihan hubungan industrial.

Demikian perjanjian ini dibuat dalam rangkap 2 (dua) yang mempunyai kekuatan hukum yang sama.

Perusahaan: Raka Prasetya

Karyawan: Dimas Aryaputra
`;

export const pkwtAudit: Audit = {
  source: "SAMPLE",
  summary: "Upah, cuti, dan jaminan sosialnya wajar. Masalahnya ada pada cara kontrak ini mengikat Anda: ijazah ditahan dan keluar lebih awal didenda Rp25 juta, sementara Perusahaan boleh berhenti kapan saja tanpa ganti rugi.",
  findings: [
    {
      clause: "c1",
      risk: "FAIR",
      excerpt: "berlaku selama 12 (dua belas) bulan",
      headline: "Jangka waktunya jelas",
      plain: "Ada tanggal mulai, tanggal selesai, dan pekerjaan yang dituju. Batas untuk kontrak pertama adalah 2 tahun.",
      basis: [{ law: "UU27", article: "Pasal 82", says: "PKWT paling lama 2 tahun dan dapat diperpanjang paling banyak dua kali, masing-masing paling lama 1 tahun." }],
    },
    {
      clause: "c2",
      risk: "CAUTION",
      excerpt: "tanpa memerlukan persetujuan Karyawan",
      headline: "Anda bisa dipindah ke mana saja tanpa ditanya",
      plain: "Jabatan, tugas, dan kota tempat Anda bekerja bisa berubah sepihak. Minta agar perubahan dibicarakan dulu dan biaya pindah ditanggung Perusahaan.",
      basis: [{ law: "UU27", article: "Pasal 80 ayat (2)", says: "Perjanjian kerja tidak dapat ditarik kembali atau diubah, kecuali atas persetujuan para pihak." }],
    },
    {
      clause: "c3",
      risk: "HIGH_RISK",
      excerpt: "masa percobaan selama 3 (tiga) bulan pertama",
      headline: "Kontrak PKWT tidak boleh memakai masa percobaan",
      plain: "Masa percobaan hanya untuk karyawan tetap. Di kontrak seperti ini syarat itu batal, dan tiga bulan itu tetap dihitung sebagai masa kerja Anda.",
      basis: [{ law: "UU27", article: "Pasal 86", says: "PKWT tidak dapat mensyaratkan masa percobaan. Jika disyaratkan, masa percobaan itu batal demi hukum dan masa kerja tetap dihitung." }],
    },
    {
      clause: "c4",
      risk: "FAIR",
      excerpt: "upah pokok sebesar Rp5.800.000 dan tunjangan tetap sebesar Rp700.000",
      headline: "Rincian upahnya terbuka",
      plain: "Upah pokoknya sekitar 89% dari upah pokok ditambah tunjangan tetap, di atas batas bawah 75%. Cocokkan jumlahnya dengan upah minimum di tempat Anda bekerja.",
      basis: [{ law: "UU27", article: "Pasal 150", says: "Upah pokok paling sedikit 75% dari jumlah upah pokok dan tunjangan tetap." }],
    },
    {
      clause: "c5",
      risk: "HIGH_RISK",
      excerpt: "Seluruh kerja lembur dianggap sudah termasuk dalam upah pokok dan tidak dibayarkan terpisah.",
      headline: "Lembur tidak dibayar",
      plain: "Kerja lembur perlu persetujuan Anda dan wajib dibayar. Ayat ini menghapus keduanya sekaligus.",
      basis: [{ law: "UU27", article: "Pasal 116", says: "Lembur harus atas persetujuan pekerja, paling lama 4 jam sehari dan 18 jam seminggu, dan wajib dibayar dengan upah lembur." }],
    },
    {
      clause: "c6",
      risk: "HIGH_RISK",
      excerpt: "menyerahkan ijazah asli pendidikan terakhir kepada Perusahaan sebagai jaminan",
      headline: "Ijazah Anda ditahan",
      plain: "Pemberi kerja dilarang mensyaratkan atau menyimpan ijazah sebagai jaminan. Tawarkan fotokopi yang dilegalisasi. Pengecualian hanya untuk ijazah dari pendidikan yang dibiayai pemberi kerja.",
      basis: [
        { law: "UU27", article: "Pasal 78", says: "Pemberi kerja dilarang mensyaratkan atau menahan ijazah dan dokumen pribadi pekerja sebagai jaminan." },
        { law: "UU27", article: "Pasal 79", says: "Dokumen yang ditahan wajib dikembalikan, dan pelanggaran dikenai sanksi." },
      ],
    },
    {
      clause: "c7",
      risk: "HIGH_RISK",
      excerpt: "Karyawan wajib membayar penalti sebesar Rp25.000.000 (dua puluh lima juta rupiah) secara tunai",
      headline: "Denda berlapis yang hanya berlaku untuk Anda",
      plain: "Pihak yang mengakhiri PKWT lebih awal memang membayar upah sampai akhir kontrak, dan itu berlaku juga bagi Perusahaan. Di sini Anda membayar itu ditambah Rp25 juta, sedangkan Perusahaan tidak membayar apa pun.",
      basis: [
        { law: "UU27", article: "Pasal 90", says: "Pihak yang mengakhiri PKWT sebelum waktunya membayar kepada pihak lain sebesar upah sampai berakhirnya jangka waktu." },
        { law: "BW", article: "Pasal 1309", says: "Hakim dapat mengubah hukuman yang dijanjikan jika sebagian perikatan sudah dilaksanakan." },
      ],
    },
    {
      clause: "c8",
      risk: "CAUTION",
      excerpt: "Perusahaan dapat memberikan uang kompensasi",
      headline: "“Dapat” seharusnya “wajib”",
      plain: "Uang kompensasi di akhir PKWT adalah hak Anda, bukan kebijakan Perusahaan. Untuk kontrak 12 bulan besarnya satu bulan upah.",
      basis: [
        { law: "UU27", article: "Pasal 88", says: "Pemberi kerja wajib membayar uang kompensasi saat PKWT berakhir." },
        { law: "PP35", article: "Pasal 16", says: "Besarnya masa kerja dibagi 12, dikali satu bulan upah." },
      ],
    },
    {
      clause: "c9",
      risk: "FAIR",
      excerpt: "cuti tahunan 12 (dua belas) hari kerja",
      headline: "Cuti dan BPJS sesuai aturan",
      plain: "Cuti tahunan 12 hari kerja adalah batas terendah menurut undang-undang, dan kontrak ini memberikannya.",
      basis: [{ law: "UU27", article: "Pasal 118", says: "Cuti tahunan paling sedikit 12 hari kerja setelah bekerja 12 bulan terus-menerus." }],
    },
    {
      clause: "c10",
      risk: "CAUTION",
      excerpt: "dilarang bekerja pada perusahaan teknologi mana pun di Indonesia",
      headline: "Dua tahun tidak boleh bekerja di bidang Anda",
      plain: "Larangannya mencakup seluruh Indonesia dan seluruh bidang teknologi, tanpa imbalan. Minta dihapus, atau dipersempit ke pesaing langsung untuk beberapa bulan dengan imbalan.",
      basis: [
        { law: "UU39", article: "Pasal 38 ayat (2)", says: "Setiap orang berhak dengan bebas memilih pekerjaan yang disukainya." },
        { law: "BW", article: "Pasal 1601x", says: "Hakim dapat membatalkan larangan bekerja yang merugikan pekerja secara tidak adil." },
      ],
    },
    {
      clause: "c11",
      risk: "FAIR",
      excerpt: "Perselisihan diselesaikan dahulu melalui perundingan kedua belah pihak.",
      headline: "Jalur sengketanya lazim",
      plain: "Dimulai dari berunding, lalu mediasi di dinas tenaga kerja, baru pengadilan hubungan industrial.",
      basis: [{ law: "UU2", article: "Pasal 3", says: "Perselisihan hubungan industrial wajib diupayakan dahulu melalui perundingan bipartit." }],
    },
  ],
};
