import type { Basis } from "@/lib/contract/types";

/**
 * Every rule that a note may name. The AI chooses from this list by its id and can't cite anything else, so it can't invent an article.
 * Each one was read in the text of the law between 31 December 2026 and 1 January 2027. See docs/law.md.
 */
export const ARTICLES = {
  "uu27-78": { law: "UU27", article: "Pasal 78", says: "Pemberi kerja dilarang mensyaratkan atau menahan ijazah dan dokumen pribadi pekerja sebagai jaminan." },
  "uu27-80": { law: "UU27", article: "Pasal 80 ayat (2)", says: "Perjanjian kerja tidak dapat ditarik kembali atau diubah, kecuali atas persetujuan para pihak." },
  "uu27-82": { law: "UU27", article: "Pasal 82", says: "PKWT paling lama 2 tahun dan dapat diperpanjang paling banyak dua kali, masing-masing paling lama 1 tahun, dengan pemberitahuan tertulis 7 hari sebelumnya." },
  "uu27-86": { law: "UU27", article: "Pasal 86", says: "PKWT tidak dapat mensyaratkan masa percobaan. Jika disyaratkan, masa percobaan itu batal demi hukum dan masa kerja tetap dihitung." },
  "uu27-88": { law: "UU27", article: "Pasal 88", says: "Pemberi kerja wajib membayar uang kompensasi saat PKWT berakhir." },
  "uu27-90": { law: "UU27", article: "Pasal 90", says: "Pihak yang mengakhiri PKWT sebelum waktunya, baik pekerja maupun pemberi kerja, membayar kepada pihak lain sebesar upah sampai berakhirnya jangka waktu." },
  "uu27-92": { law: "UU27", article: "Pasal 92", says: "Masa percobaan hanya untuk PKWTT, paling lama 3 bulan, dengan upah paling sedikit 75% dan tidak di bawah upah minimum." },
  "uu27-115": { law: "UU27", article: "Pasal 115", says: "Jam kerja paling lama 40 jam seminggu: 7 jam sehari untuk 6 hari kerja atau 8 jam sehari untuk 5 hari kerja. Sektor tertentu dikecualikan." },
  "uu27-116": { law: "UU27", article: "Pasal 116", says: "Lembur harus atas persetujuan pekerja, paling lama 4 jam sehari dan 18 jam seminggu, dan wajib dibayar dengan upah lembur." },
  "uu27-118": { law: "UU27", article: "Pasal 118", says: "Cuti tahunan paling sedikit 12 hari kerja setelah bekerja 12 bulan terus-menerus." },
  "uu27-121": { law: "UU27", article: "Pasal 121", says: "Cuti melahirkan paling singkat 3 bulan pertama dan dapat diperpanjang jika ada kondisi khusus." },
  "uu27-135": { law: "UU27", article: "Pasal 135", says: "Upah wajib dibayar sesuai kesepakatan. Kesepakatan upah di bawah ketentuan peraturan batal demi hukum, dan pemberi kerja yang terlambat membayar dikenai denda." },
  "uu27-149": { law: "UU27", article: "Pasal 149", says: "Upah tetap dibayar saat pekerja sakit, cuti, dan mengalami peristiwa keluarga tertentu." },
  "uu27-150": { law: "UU27", article: "Pasal 150", says: "Upah pokok paling sedikit 75% dari jumlah upah pokok dan tunjangan tetap." },
  "uu27-155": { law: "UU27", article: "Pasal 155 ayat (2)", says: "Pemberi kerja wajib mengikutsertakan pekerjanya dalam program jaminan sosial." },
  "uu27-228": { law: "UU27", article: "Pasal 228", says: "PHK wajib dirundingkan lebih dahulu. PHK tanpa kesepakatan atau penetapan lembaga yang berwenang batal demi hukum." },
  "uu27-230": { law: "UU27", article: "Pasal 230", says: "PHK dilarang karena, antara lain, menikah, hamil, melahirkan, menyusui, menjalankan ibadah, atau berserikat. PHK seperti itu batal demi hukum." },
  "uu27-231": { law: "UU27", article: "Pasal 231", says: "PHK hanya dapat terjadi karena alasan yang disebut undang-undang. Pekerja dapat mengundurkan diri dengan pemberitahuan tertulis 30 hari sebelumnya." },
  "uu27-232": { law: "UU27", article: "Pasal 232", says: "Saat PHK, pemberi kerja wajib membayar pesangon, uang penghargaan masa kerja, dan uang penggantian hak." },
  "pp35-16": { law: "PP35", article: "Pasal 16", says: "Besar uang kompensasi PKWT adalah masa kerja dibagi 12, dikali satu bulan upah." },
  "uu39-38": { law: "UU39", article: "Pasal 38 ayat (2)", says: "Setiap orang berhak dengan bebas memilih pekerjaan yang disukainya." },
  "uu2-3": { law: "UU2", article: "Pasal 3", says: "Perselisihan hubungan industrial wajib diupayakan dahulu melalui perundingan bipartit." },
  "bw-1154": { law: "BW", article: "Pasal 1154", says: "Kreditur tidak boleh menjadikan barang gadai miliknya saat debitur ingkar. Syarat yang bertentangan dengan ini batal." },
  "bw-1247": { law: "BW", article: "Pasal 1247", says: "Ganti rugi terbatas pada kerugian yang dapat diduga saat perikatan dibuat, kecuali ada tipu daya." },
  "bw-1248": { law: "BW", article: "Pasal 1248", says: "Ganti rugi hanya mencakup akibat langsung dari tidak dipenuhinya perikatan." },
  "bw-1256": { law: "BW", article: "Pasal 1256", says: "Perikatan batal jika pelaksanaannya semata-mata bergantung pada kemauan orang yang terikat." },
  "bw-1266": { law: "BW", article: "Pasal 1266", says: "Pembatalan karena satu pihak tidak memenuhi kewajiban harus dimintakan kepada pengadilan." },
  "bw-1307": { law: "BW", article: "Pasal 1307", says: "Hukuman dimaksudkan sebagai pengganti kerugian yang diderita." },
  "bw-1309": { law: "BW", article: "Pasal 1309", says: "Hakim dapat mengubah hukuman yang dijanjikan jika sebagian perikatan sudah dilaksanakan." },
  "bw-1320": { law: "BW", article: "Pasal 1320", says: "Sahnya persetujuan memerlukan kesepakatan, kecakapan, suatu hal tertentu, dan sebab yang tidak terlarang." },
  "bw-1338-1": { law: "BW", article: "Pasal 1338", says: "Persetujuan yang dibuat secara sah mengikat seperti undang-undang bagi yang membuatnya." },
  "bw-1338-2": { law: "BW", article: "Pasal 1338 ayat (2)", says: "Persetujuan tidak dapat ditarik kembali selain dengan kesepakatan kedua belah pihak." },
  "bw-1338-3": { law: "BW", article: "Pasal 1338 ayat (3)", says: "Persetujuan harus dilaksanakan dengan itikad baik." },
  "bw-1550": { law: "BW", article: "Pasal 1550", says: "Pihak yang menyewakan wajib memberi penyewa kenikmatan yang tenteram atas barang sewa selama masa sewa." },
  "bw-1551": { law: "BW", article: "Pasal 1551", says: "Selama masa sewa, pihak yang menyewakan melakukan perbaikan yang perlu, kecuali yang menjadi kewajiban penyewa." },
  "bw-1570": { law: "BW", article: "Pasal 1570", says: "Sewa yang dibuat tertulis berakhir demi hukum setelah waktu yang ditentukan lewat." },
  "bw-1576": { law: "BW", article: "Pasal 1576", says: "Penjualan barang sewa tidak memutuskan sewa yang dibuat sebelumnya, kecuali diperjanjikan." },
  "bw-1601x": { law: "BW", article: "Pasal 1601x", says: "Hakim dapat membatalkan larangan bekerja yang merugikan pekerja secara tidak adil." },
  "bw-1611": { law: "BW", article: "Pasal 1611", says: "Pemberi tugas boleh memutuskan pemborongan asal mengganti sepenuhnya biaya yang sudah dikeluarkan dan keuntungan yang hilang." },
  "uu28-16": { law: "UU28", article: "Pasal 16 ayat (2)", says: "Hak ekonomi dapat dialihkan melalui perjanjian tertulis." },
  "uu28-36": { law: "UU28", article: "Pasal 36", says: "Hak cipta atas karya pesanan ada pada pembuatnya, kecuali diperjanjikan lain." },
} as const satisfies Record<string, Basis>;

export type ArticleId = keyof typeof ARTICLES;
export const isArticle = (id: string): id is ArticleId => Object.hasOwn(ARTICLES, id);
export const basisOf = (ids: readonly ArticleId[]): Basis[] => ids.map((id) => ({ ...ARTICLES[id] }));
