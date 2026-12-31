import type { Ask, Kind, Risk } from "@/lib/contract/types";
import type { ArticleId } from "@/lib/law/articles";
import type { Context, Roles } from "./context";

/** A sentence, with the clause that it stands in for rules that need to know what else is said there. */
type Place = Context & { clause: string; title: string };
export type Rule = {
  id: string;
  /** The kinds of contract that it makes sense for. Left out: all of them. */
  kinds?: readonly Kind[];
  risk: Risk;
  hit: (sentence: string, place: Place) => boolean;
  headline: string;
  plain: string;
  basis: readonly ArticleId[];
  /** {kuat} and {lemah} stand for the names that the contract gives to the two sides. */
  ask: Ask;
};

const all = (text: string, ...patterns: RegExp[]) => patterns.every((pattern) => pattern.test(text));
const any = (text: string, ...patterns: RegExp[]) => patterns.some((pattern) => pattern.test(text));
/** "Whenever it likes", in the ways in which Indonesian contracts say it. */
const AT_WILL = /sewaktu-waktu|setiap saat|setiap waktu|kapan saja|kapan pun|kapanpun|secara sepihak|sepihak|atas kebijakan(?:nya)? sendiri|tanpa (?:\p{L}+ ){0,2}(?:persetujuan|pemberitahuan|alasan|izin)/iu;
const MONEY = /rp\.?\s?\d|\d\s*(?:x|kali)\s*(?:upah|gaji)|juta rupiah/iu;
const END = /mengakhiri|memutus(?:kan)?|membatalkan|menghentikan|memberhentikan|pengakhiran|pemutusan|\bphk\b/iu;
const NOT_ALLOWED = /tidak (?:dapat|boleh|berhak|diperkenankan|dibenarkan|diperbolehkan|bisa)|dilarang|tanpa (?:persetujuan|izin) (?:tertulis )?(?:dari )?(?:kedua|para) pihak/iu;
const MUTUAL = /(?:kedua belah|para|masing-masing|salah satu) pihak/iu;
const DAYS = /(\d{1,3})\s*(?:\([^)]{1,30}\)\s*)?hari/iu;

const percent = (text: string): number | null => {
  const match = /(\d{1,3}(?:[.,]\d{1,3})?)\s*(?:%|(?:\([^)]{1,30}\)\s*)?persen)/iu.exec(text);
  return match ? Number(match[1]!.replace(",", ".")) : null;
};

export const RULES: readonly Rule[] = [
  {
    id: "documents-held",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s) => {
      if (!/ijazah|dokumen (?:pribadi|asli)|\bktp\b asli|akta kelahiran|akte kelahiran|buku nikah|paspor|\bbpkb\b|sertifikat asli/iu.test(s)) return false;
      if (/(?:tidak|dilarang|tanpa)\s+(?:\p{L}+\s+){0,3}(?:menahan|menyimpan|meminta|mensyaratkan|menyerahkan|ditahan|disimpan|diserahkan|penahanan|dijadikan)/iu.test(s)) return false;
      if (/fotokopi|foto kopi|salinan|legalisir/iu.test(s) && !/asli/iu.test(s)) return false;
      return /menyerahkan|diserahkan|penyerahan|menahan|ditahan|penahanan|menyimpan|disimpan|dititipkan|menitipkan|jaminan|diserahkan/iu.test(s);
    },
    headline: "Ijazah atau dokumen pribadi Anda ditahan",
    plain: "Pemberi kerja dilarang mensyaratkan atau menyimpan dokumen pribadi sebagai jaminan. Tawarkan fotokopi yang dilegalisasi. Pengecualian hanya untuk ijazah dari pendidikan yang dibiayai pemberi kerja.",
    basis: ["uu27-78"],
    ask: { message: "Saya keberatan menyerahkan ijazah asli sebagai jaminan, karena undang-undang ketenagakerjaan yang baru melarangnya. Sebagai gantinya, saya siap menyerahkan fotokopi yang dilegalisasi dan memperlihatkan aslinya untuk dicocokkan.", revision: "{lemah} menyerahkan fotokopi ijazah yang telah dilegalisasi. {kuat} tidak menyimpan ijazah asli maupun dokumen pribadi {lemah} lainnya." },
  },
  {
    id: "family-ban",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s) => /\bmenikah|pernikahan|\bhamil|kehamilan|melahirkan/iu.test(s) && any(s, /dilarang|tidak (?:boleh|diperkenankan|diperbolehkan|akan)\s+(?:\p{L}+\s+){0,2}(?:menikah|hamil|melahirkan)/iu, /mengundurkan diri|diberhentikan|dianggap (?:berhenti|mengundurkan)|\bberakhir\b|pemutusan/iu) && !/cuti|tidak (?:dapat )?(?:menjadi alasan|diberhentikan|memutus)/iu.test(s),
    headline: "Menikah atau hamil bisa membuat Anda kehilangan pekerjaan",
    plain: "Undang-undang melarang pemutusan hubungan kerja karena menikah, hamil, melahirkan, atau menyusui. Pemutusan seperti itu batal demi hukum.",
    basis: ["uu27-230"],
    ask: { message: "Ketentuan tentang pernikahan dan kehamilan ini bertentangan dengan undang-undang ketenagakerjaan, sehingga sebaiknya dihapus dari kontrak agar tidak menimbulkan masalah bagi kedua pihak.", revision: "Pernikahan, kehamilan, dan persalinan {lemah} tidak memengaruhi hubungan kerja. Hak cuti melahirkan diberikan sesuai peraturan perundang-undangan." },
  },
  {
    id: "overtime-unpaid",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s) => all(s, /lembur|melebihi (?:jam|waktu) kerja|di luar jam kerja/iu, /(?:sudah|telah)?\s*termasuk (?:di )?dalam|tidak (?:akan )?(?:di)?(?:bayar|berikan|perhitungkan|berhak|mendapat|memperoleh|menuntut)|tidak ada (?:upah|uang|bayaran)|tanpa (?:upah|bayaran|kompensasi|pembayaran|tambahan)/iu) && !/tidak (?:diperintahkan|disetujui)|tanpa (?:perintah|persetujuan) (?:tertulis )?(?:dari )?(?:atasan|perusahaan)/iu.test(s),
    headline: "Lembur tidak dibayar",
    plain: "Kerja lembur perlu persetujuan Anda dan wajib dibayar. Jam pertama dihitung 1,5 kali upah per jam dan jam berikutnya 2 kali.",
    basis: ["uu27-116"],
    ask: { message: "Saya bersedia lembur saat dibutuhkan. Agar sesuai aturan, saya mengusulkan lembur didasarkan pada perintah tertulis yang saya setujui dan dibayar dengan upah lembur.", revision: "Kerja lembur dilakukan atas perintah tertulis {kuat} dan persetujuan {lemah}, paling lama 4 (empat) jam sehari dan 18 (delapan belas) jam seminggu, serta dibayar dengan upah lembur sesuai peraturan perundang-undangan." },
  },
  {
    id: "probation-in-fixed-term",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s, { fixedTerm }) => fixedTerm && /masa percobaan|\bprobation\b/iu.test(s) && !/tanpa masa percobaan|tidak (?:ada|terdapat|mensyaratkan|dikenakan|menjalani|memberlakukan)/iu.test(s),
    headline: "Kontrak PKWT tidak boleh memakai masa percobaan",
    plain: "Masa percobaan hanya untuk karyawan tetap. Di kontrak waktu tertentu syarat itu batal, dan masanya tetap dihitung sebagai masa kerja Anda.",
    basis: ["uu27-86"],
    ask: { message: "Karena kontrak ini perjanjian kerja waktu tertentu, masa percobaan tidak dapat disyaratkan. Saya mengusulkan ketentuan ini dihapus. Jika diperlukan, penilaian kinerja berkala tetap bisa dilakukan.", revision: "Perjanjian ini tidak mensyaratkan masa percobaan. {kuat} dapat melakukan penilaian kinerja berkala dan menyampaikan hasilnya kepada {lemah}." },
  },
  {
    id: "probation-too-long",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s) => {
      const months = /percobaan[^.]*?(\d{1,2})\s*(?:\([^)]{1,30}\)\s*)?bulan/iu.exec(s);
      return months !== null && Number(months[1]) > 3;
    },
    headline: "Masa percobaannya terlalu lama",
    plain: "Masa percobaan karyawan tetap paling lama 3 bulan, dengan upah paling sedikit 75% dan tidak di bawah upah minimum.",
    basis: ["uu27-92"],
    ask: { message: "Masa percobaan paling lama 3 bulan menurut undang-undang. Saya mengusulkan lamanya disesuaikan.", revision: "{lemah} menjalani masa percobaan paling lama 3 (tiga) bulan dengan upah sesuai peraturan perundang-undangan." },
  },
  {
    id: "resignation-penalty",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s, { weak }) => /mengundurkan diri|pengunduran diri|\bresign\b|berhenti (?:bekerja|sebelum)|mengakhiri/iu.test(s) && weak.test(s) && /penalti|\bdenda|ganti rugi|membayar|mengembalikan|dipotong/iu.test(s) && MONEY.test(s) && !/tidak (?:dikenakan|dikenai|wajib|perlu)|tanpa (?:denda|penalti|dikenai)/iu.test(s),
    headline: "Ada denda kalau Anda keluar lebih awal",
    plain: "Pihak yang mengakhiri PKWT lebih awal memang membayar upah sampai akhir kontrak, dan itu berlaku juga bagi pemberi kerja. Denda tambahan dengan angka tetap membebani Anda lebih dari itu, dan hakim dapat mengubahnya.",
    basis: ["uu27-90", "bw-1309"],
    ask: { message: "Saya memahami perlunya kepastian masa kerja. Namun denda dengan angka tetap ini berat dan hanya berlaku untuk saya. Saya mengusulkan akibat pengakhiran lebih awal dibuat sama bagi kedua pihak, sesuai undang-undang, dengan pemberitahuan 30 hari.", revision: "Pihak yang mengakhiri perjanjian ini sebelum waktunya memberitahukannya secara tertulis paling lambat 30 (tiga puluh) hari sebelumnya. Akibatnya bagi kedua belah pihak mengikuti peraturan perundang-undangan, tanpa denda tambahan." },
  },
  {
    id: "training-bond",
    kinds: ["EMPLOYMENT"],
    risk: "CAUTION",
    hit: (s) => all(s, /ikatan dinas|biaya (?:pelatihan|pendidikan|training|rekrutmen)/iu, /mengganti|membayar|mengembalikan|menanggung|wajib/iu) && !/(?:ditanggung|dibayar|dibiayai) (?:sepenuhnya )?oleh perusahaan(?! dan)|proporsional/iu.test(s),
    headline: "Ada ikatan dinas atau penggantian biaya pelatihan",
    plain: "Ikatan seperti ini membuat Anda sulit keluar. Minta rincian biaya yang nyata, batas waktu ikatannya, dan jumlah yang berkurang setiap bulan Anda bekerja.",
    basis: ["uu27-231", "bw-1309"],
    ask: { message: "Untuk biaya pelatihan, saya mengusulkan jumlahnya dirinci sesuai bukti dan berkurang secara proporsional setiap bulan saya bekerja.", revision: "Jika {lemah} mengundurkan diri dalam masa ikatan dinas, {lemah} mengganti biaya pelatihan yang nyata dan dibuktikan dengan kuitansi, dikurangi secara proporsional menurut masa kerja yang telah dijalani." },
  },
  {
    id: "severance-denied",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s) => all(s, /pesangon|uang kompensasi|kompensasi (?:akhir|pkwt)|penghargaan masa kerja|penggantian hak/iu, /tidak (?:akan )?(?:berhak|mendapat|memperoleh|diberikan|dibayarkan|menerima|menuntut|berkewajiban|wajib)|tanpa (?:kewajiban|pesangon|uang|membayar|kompensasi)|melepaskan|ditiadakan/iu) && !/tidak mengurangi/iu.test(s),
    headline: "Hak uang Anda saat kontrak berakhir dihapus",
    plain: "Uang kompensasi di akhir PKWT dan pesangon saat PHK adalah kewajiban menurut undang-undang. Kontrak tidak bisa menghapusnya.",
    basis: ["uu27-88", "uu27-232"],
    ask: { message: "Hak kompensasi saat hubungan kerja berakhir diatur oleh undang-undang, jadi saya mengusulkan kalimat yang meniadakannya diganti.", revision: "Pada saat hubungan kerja berakhir, {kuat} membayar uang kompensasi atau pesangon dan hak lainnya kepada {lemah} sesuai peraturan perundang-undangan." },
  },
  {
    id: "compensation-optional",
    kinds: ["EMPLOYMENT"],
    risk: "CAUTION",
    hit: (s) => all(s, /uang kompensasi|kompensasi (?:akhir|pkwt)|pesangon/iu, /dapat memberikan|dapat diberikan|kebijakan|kebijaksanaan|kemampuan perusahaan|pertimbangan perusahaan/iu),
    headline: "“Dapat” seharusnya “wajib”",
    plain: "Uang kompensasi di akhir PKWT adalah hak Anda, bukan kebijakan perusahaan. Untuk kontrak 12 bulan besarnya satu bulan upah.",
    basis: ["uu27-88", "pp35-16"],
    ask: { message: "Uang kompensasi di akhir PKWT bersifat wajib dan rumusnya sudah ditentukan. Saya mengusulkan kalimatnya disesuaikan agar jelas bagi kedua pihak.", revision: "Pada saat perjanjian berakhir, {kuat} membayar uang kompensasi kepada {lemah} sebesar masa kerja dibagi 12 (dua belas) dikali 1 (satu) bulan upah." },
  },
  {
    id: "wage-below-minimum",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s) => /(?:di bawah|lebih rendah dari|kurang dari)\s+(?:ketentuan )?(?:upah minimum|\bum[pk]\b)/iu.test(s) && !/tidak (?:boleh |akan |dapat )?(?:\p{L}+ )?(?:di bawah|lebih rendah|kurang)/iu.test(s),
    headline: "Upahnya di bawah upah minimum",
    plain: "Kesepakatan upah di bawah ketentuan peraturan batal demi hukum, walaupun Anda menandatanganinya.",
    basis: ["uu27-135"],
    ask: { message: "Upah tidak dapat disepakati di bawah upah minimum. Saya mengusulkan besarnya disesuaikan.", revision: "{kuat} membayar upah kepada {lemah} paling sedikit sebesar upah minimum yang berlaku di tempat kerja." },
  },
  {
    id: "wage-held",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s) => any(s, /(?:menahan|menunda|ditahan|ditunda|disimpan|penahanan|penundaan)\s+(?:\p{L}+\s+){0,3}(?:upah|gaji)|(?:upah|gaji)\s+(?:\p{L}+\s+){0,4}(?:ditahan|ditunda|disimpan)/iu) || (/(?:memotong|menurunkan|mengurangi|pemotongan)\s+(?:\p{L}+\s+){0,2}(?:upah|gaji)/iu.test(s) && AT_WILL.test(s)),
    headline: "Upah Anda bisa ditahan atau dipotong",
    plain: "Upah wajib dibayar sesuai kesepakatan, dan pemberi kerja yang terlambat membayar dikenai denda. Memotong upah sepihak berarti mengubah kontrak tanpa persetujuan Anda.",
    basis: ["uu27-135", "uu27-80"],
    ask: { message: "Saya mengusulkan upah dibayar penuh dan tepat waktu. Kalau ada potongan, sebaiknya jenisnya disebut di kontrak dan disetujui lebih dahulu.", revision: "{kuat} membayar upah secara penuh dan tepat waktu. Pemotongan upah hanya untuk hal yang diwajibkan peraturan perundang-undangan atau yang disetujui tertulis oleh {lemah}." },
  },
  {
    id: "no-social-security",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s) => all(s, /bpjs|jaminan sosial|jaminan kesehatan/iu, /tidak (?:akan )?(?:didaftarkan|diikutsertakan|mendaftarkan|mengikutsertakan|menanggung|berhak|mendapat|memperoleh|diberikan|berkewajiban)|menanggung sendiri|ditanggung sendiri|tanggungan (?:karyawan|pekerja)|setelah (?:lulus|masa percobaan|\d+)/iu),
    headline: "Anda tidak didaftarkan ke jaminan sosial",
    plain: "Pemberi kerja wajib mengikutsertakan pekerjanya dalam jaminan sosial, termasuk pekerja kontrak.",
    basis: ["uu27-155"],
    ask: { message: "Kepesertaan jaminan sosial wajib bagi setiap pekerja. Saya mengusulkan pendaftaran BPJS dimulai sejak hari pertama bekerja.", revision: "{kuat} mengikutsertakan {lemah} dalam program BPJS Kesehatan dan BPJS Ketenagakerjaan sejak hari pertama bekerja." },
  },
  {
    id: "no-leave",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s) => /tidak (?:berhak|mendapat(?:kan)?|memperoleh|diberikan|ada)\s+(?:\p{L}+\s+){0,2}cuti|cuti (?:\p{L}+ ){0,2}(?:ditiadakan|tidak (?:diberikan|berlaku))/iu.test(s) && !/di luar|melebihi|selain/iu.test(s),
    headline: "Hak cuti Anda ditiadakan",
    plain: "Setelah bekerja 12 bulan terus-menerus Anda berhak atas cuti tahunan paling sedikit 12 hari kerja, juga sebagai pekerja kontrak.",
    basis: ["uu27-118"],
    ask: { message: "Hak cuti tahunan diatur undang-undang, jadi saya mengusulkan ketentuannya dicantumkan.", revision: "{lemah} berhak atas cuti tahunan paling sedikit 12 (dua belas) hari kerja setelah bekerja 12 (dua belas) bulan terus-menerus." },
  },
  {
    id: "long-hours",
    kinds: ["EMPLOYMENT"],
    risk: "CAUTION",
    hit: (s) => {
      if (/lembur|istirahat|cuti/iu.test(s)) return false;
      const day = /(\d{1,2})\s*(?:\([^)]{1,30}\)\s*)?jam\s*(?:kerja\s*)?(?:se|per |setiap |dalam (?:satu|1) )\s?hari/iu.exec(s);
      const week = /(\d{2})\s*(?:\([^)]{1,30}\)\s*)?jam\s*(?:kerja\s*)?(?:se|per |setiap |dalam (?:satu|1) )\s?minggu/iu.exec(s);
      return (day !== null && Number(day[1]) > 8) || (week !== null && Number(week[1]) > 40);
    },
    headline: "Jam kerjanya melebihi batas umum",
    plain: "Batas umumnya 40 jam seminggu. Kelebihannya adalah lembur yang harus Anda setujui dan harus dibayar. Beberapa sektor punya aturan sendiri, jadi tanyakan dasarnya.",
    basis: ["uu27-115", "uu27-116"],
    ask: { message: "Jam kerja di kontrak ini melebihi 40 jam seminggu. Saya mengusulkan jam kerja normal mengikuti batas undang-undang, dan kelebihannya dihitung sebagai lembur.", revision: "Waktu kerja adalah 8 (delapan) jam sehari dan 40 (empat puluh) jam seminggu untuk 5 (lima) hari kerja. Kelebihan jam kerja dihitung sebagai lembur." },
  },
  {
    id: "fixed-term-too-long",
    kinds: ["EMPLOYMENT"],
    risk: "CAUTION",
    hit: (s, { fixedTerm }) => {
      if (!fixedTerm || !/jangka waktu|berlaku selama|selama|masa kontrak/iu.test(s) || /setelah|sesudah|kerahasiaan|sejak perjanjian berakhir/iu.test(s)) return false;
      const years = /(\d{1,2})\s*(?:\([^)]{1,30}\)\s*)?tahun/iu.exec(s);
      const months = /(\d{1,3})\s*(?:\([^)]{1,40}\)\s*)?bulan/iu.exec(s);
      return /perjanjian|kontrak/iu.test(s) && ((years !== null && Number(years[1]) > 2) || (months !== null && Number(months[1]) > 24));
    },
    headline: "Kontraknya lebih lama dari batas PKWT",
    plain: "Kontrak pertama paling lama 2 tahun, lalu dapat diperpanjang paling banyak dua kali, masing-masing paling lama 1 tahun. Tanyakan mengapa jangka waktunya lebih panjang.",
    basis: ["uu27-82"],
    ask: { message: "Jangka waktu ini melebihi batas PKWT untuk kontrak pertama. Saya mengusulkan jangka waktunya disesuaikan, atau hubungan kerjanya dijadikan tetap.", revision: "Perjanjian ini berlaku paling lama 2 (dua) tahun dan dapat diperpanjang sesuai peraturan perundang-undangan." },
  },
  {
    id: "transfer-at-will",
    kinds: ["EMPLOYMENT"],
    risk: "CAUTION",
    hit: (s, { strong }) => strong.test(s) && all(s, /memutasi|mutasi|memindahkan|dipindahkan|menempatkan|ditempatkan|mengubah|mengganti/iu, /jabatan|lokasi|tempat kerja|tugas|penempatan|wilayah|cabang|kota|posisi/iu) && AT_WILL.test(s) && !NOT_ALLOWED.test(s.replace(/tanpa (?:memerlukan )?persetujuan (?:dari )?\p{L}+/giu, "")),
    headline: "Anda bisa dipindah tanpa ditanya",
    plain: "Jabatan, tugas, atau tempat kerja Anda bisa berubah sepihak. Minta agar perubahan dibicarakan dulu dan biaya pindah ditanggung perusahaan.",
    basis: ["uu27-80"],
    ask: { message: "Saya terbuka untuk penugasan lain. Agar bisa bersiap, saya mengusulkan pemindahan jabatan atau lokasi dibicarakan lebih dahulu dan disepakati tertulis.", revision: "Perubahan jabatan, tugas, atau lokasi kerja dilakukan atas persetujuan tertulis {lemah} dengan pemberitahuan paling lambat 14 (empat belas) hari sebelumnya. Biaya pemindahan ditanggung {kuat}." },
  },
  {
    id: "non-compete",
    kinds: ["EMPLOYMENT", "SERVICE"],
    risk: "CAUTION",
    hit: (s) => /(?:dilarang|tidak (?:boleh|diperkenankan|diperbolehkan|akan|dibenarkan))\s+(?:\p{L}+\s+){0,3}(?:bekerja|menerima pekerjaan|mendirikan|menjalankan usaha|membuka usaha)/iu.test(s) && /setelah|sesudah|pasca|sejak (?:perjanjian|hubungan kerja|kontrak)?\s*(?:ini )?berakhir|pesaing|kompetitor|sejenis/iu.test(s),
    headline: "Anda dilarang bekerja di tempat lain sesudahnya",
    plain: "Larangan seperti ini membatasi hak Anda memilih pekerjaan. Minta dihapus, atau dipersempit ke pesaing langsung untuk beberapa bulan dengan imbalan.",
    basis: ["uu39-38", "bw-1601x"],
    ask: { message: "Saya siap menjaga kerahasiaan informasi. Namun larangan bekerja ini menutup mata pencaharian saya. Saya mengusulkan ketentuannya diganti dengan kewajiban menjaga kerahasiaan.", revision: "Setelah perjanjian berakhir, {lemah} bebas bekerja di mana pun dan tetap menjaga kerahasiaan informasi {kuat} selama 12 (dua belas) bulan." },
  },
  {
    id: "dismissal-at-will",
    kinds: ["EMPLOYMENT"],
    risk: "HIGH_RISK",
    hit: (s, { strong }) => strong.test(s) && END.test(s) && (AT_WILL.test(s) || /tanpa (?:adanya )?(?:kewajiban|ganti rugi|kompensasi|pesangon|membayar)/iu.test(s)) && !MUTUAL.test(s) && !NOT_ALLOWED.test(s) && !/mengubah|pelanggaran berat/iu.test(s),
    headline: "Anda bisa diberhentikan kapan saja",
    plain: "Pemutusan hubungan kerja perlu alasan yang sah dan perundingan lebih dahulu. Di PKWT, pihak yang mengakhiri lebih awal membayar upah sampai akhir kontrak, juga kalau pihak itu perusahaan.",
    basis: ["uu27-90", "uu27-228"],
    ask: { message: "Ketentuan ini membuat hubungan kerja bisa berakhir tanpa alasan dan tanpa hak apa pun bagi saya. Saya mengusulkan pengakhiran mengikuti alasan dan tata cara menurut undang-undang, dengan akibat yang sama bagi kedua pihak.", revision: "Pengakhiran perjanjian oleh {kuat} hanya dilakukan karena alasan dan dengan tata cara menurut peraturan perundang-undangan, dengan membayar seluruh hak {lemah}." },
  },
  {
    id: "deposit-forfeited",
    kinds: ["RENT"],
    risk: "HIGH_RISK",
    hit: (s) => all(s, /uang jaminan|deposit|uang muka sewa|jaminan sewa/iu, /hangus|tidak (?:dapat |akan |bisa )?(?:dikembalikan|diminta kembali|diminta)|menjadi (?:hak )?milik/iu) && !/apabila|jika|bila|dalam hal|kecuali/iu.test(s),
    headline: "Uang jaminan Anda pasti hangus",
    plain: "Uang jaminan gunanya menutup kerusakan atau tunggakan, bukan menjadi milik pemilik. Kalau tidak ada keduanya, uang itu seharusnya kembali kepada Anda.",
    basis: ["bw-1338-3", "bw-1307"],
    ask: { message: "Uang jaminan seharusnya kembali bila tidak ada kerusakan atau tunggakan. Saya mengusulkan pengembaliannya diatur dengan jelas.", revision: "{kuat} mengembalikan uang jaminan paling lambat 14 (empat belas) hari setelah masa sewa berakhir, dikurangi biaya perbaikan kerusakan atau tunggakan yang dibuktikan dengan rincian tertulis." },
  },
  {
    id: "deposit-no-deadline",
    kinds: ["RENT"],
    risk: "CAUTION",
    hit: (s, { clause }) => all(s, /uang jaminan|deposit|jaminan sewa/iu, /dikembalikan|mengembalikan|pengembalian/iu) && !/\d{1,3}\s*(?:\([^)]{1,30}\)\s*)?(?:hari|minggu|bulan)/iu.test(clause) && !/pada (?:hari|saat|tanggal)|seketika|langsung/iu.test(s),
    headline: "Tidak ada batas waktu pengembalian deposit",
    plain: "Tanpa tanggal, uang Anda bisa tertahan berbulan-bulan. Minta batas yang pasti, misalnya 14 hari, dengan rincian untuk setiap potongan. Kami tidak menemukan undang-undang yang mengatur tenggat deposit, jadi kontrak inilah pegangan Anda.",
    basis: ["bw-1338-3"],
    ask: { message: "Agar jelas bagi kita berdua, saya mengusulkan batas waktu pengembalian uang jaminan dan rincian tertulis untuk setiap potongan.", revision: "{kuat} mengembalikan uang jaminan paling lambat 14 (empat belas) hari setelah masa sewa berakhir. Setiap potongan disertai rincian biaya dan foto kerusakan yang dinilai bersama oleh kedua belah pihak." },
  },
  {
    id: "rent-raise-at-will",
    kinds: ["RENT"],
    risk: "HIGH_RISK",
    hit: (s) => all(s, /menaikkan|kenaikan|menyesuaikan|mengubah|perubahan/iu, /(?:harga|biaya|tarif|uang|nilai)\s*(?:sewa)?/iu, /sewa/iu) && (AT_WILL.test(s) || /selama masa sewa/iu.test(s)) && !/tidak (?:dapat|boleh|akan|berhak|ada|mengalami)/iu.test(s),
    headline: "Harga sewa bisa naik di tengah masa sewa",
    plain: "Harga yang sudah disepakati tidak ada artinya jika satu pihak boleh mengubahnya sendiri. Kenaikan seharusnya hanya berlaku untuk perpanjangan.",
    basis: ["bw-1338-2"],
    ask: { message: "Karena harga sudah kita sepakati untuk satu masa sewa, saya mengusulkan harga tetap sampai masa sewa berakhir. Penyesuaian bisa kita bicarakan saat perpanjangan.", revision: "Harga sewa tidak berubah selama masa sewa. Harga untuk masa perpanjangan disepakati tertulis oleh kedua belah pihak paling lambat 60 (enam puluh) hari sebelum masa sewa berakhir." },
  },
  {
    id: "all-repairs",
    kinds: ["RENT"],
    risk: "CAUTION",
    hit: (s, { weak }) => all(s, /perbaikan|kerusakan|perawatan|pemeliharaan/iu, /seluruh|semua|segala|setiap|atap|dinding|struktur/iu) && new RegExp(`(?:tanggungan|beban|tanggung jawab|ditanggung|dibebankan|oleh|kepada)\\s+(?:oleh |kepada |sepenuhnya )?${weak.source}`, "iu").test(s) && !/akibat|disebabkan|karena (?:kelalaian|kesalahan)|ringan|kecil/iu.test(s),
    headline: "Perbaikan besar dibebankan kepada Anda",
    plain: "Wajarnya penyewa menanggung perawatan harian, sedangkan perbaikan bangunan ditanggung pemilik. Pisahkan keduanya di kontrak.",
    basis: ["bw-1551"],
    ask: { message: "Saya siap merawat bangunan dan menanggung kerusakan akibat pemakaian saya. Untuk perbaikan besar seperti atap, dinding, dan saluran, saya mengusulkan tetap menjadi tanggungan pemilik.", revision: "{lemah} menanggung perawatan harian dan kerusakan akibat kelalaiannya. {kuat} menanggung perbaikan atap, dinding, saluran air, instalasi listrik, dan bagian bangunan lainnya." },
  },
  {
    id: "entry-at-will",
    kinds: ["RENT"],
    risk: "HIGH_RISK",
    hit: (s, { strong }) => strong.test(s) && all(s, /memasuki|\bmasuk\b|memeriksa|inspeksi|mengecek/iu, /setiap saat|kapan saja|kapan pun|sewaktu-waktu|setiap waktu|tanpa (?:\p{L}+ ){0,2}(?:pemberitahuan|izin|persetujuan)/iu) && !/dengan (?:\p{L}+ ){0,2}(?:pemberitahuan|izin|persetujuan)|tidak (?:dapat|boleh|berhak|diperkenankan)|dilarang/iu.test(s),
    headline: "Pemilik boleh masuk kapan saja",
    plain: "Selama masa sewa Anda berhak memakai tempat itu dengan tenteram. Minta pemberitahuan paling lambat 24 jam sebelumnya, kecuali keadaan darurat.",
    basis: ["bw-1550"],
    ask: { message: "Saya tidak keberatan tempat ini diperiksa. Demi kenyamanan bersama, saya mengusulkan ada pemberitahuan sehari sebelumnya, kecuali keadaan darurat.", revision: "{kuat} dapat memasuki bangunan dengan pemberitahuan paling lambat 24 (dua puluh empat) jam sebelumnya dan pada waktu yang disepakati, kecuali dalam keadaan darurat." },
  },
  {
    id: "rent-not-refunded",
    kinds: ["RENT"],
    risk: "HIGH_RISK",
    hit: (s) => all(s, /harga sewa|uang sewa|biaya sewa|sewa yang (?:telah|sudah)|pembayaran/iu, /tidak (?:dapat |akan |bisa )?(?:dikembalikan|diminta kembali|diminta)|hangus/iu) && !/uang jaminan|deposit/iu.test(s) && !/(?:apabila|jika|bila) (?:pihak )?(?:penyewa|kedua)/iu.test(s),
    headline: "Uang sewa hangus walaupun bukan salah Anda",
    plain: "Anda bisa kehilangan tempat dan sisa uang sewa tanpa berbuat salah. Minta sisa sewa dikembalikan secara proporsional kalau pemilik yang mengakhiri.",
    basis: ["bw-1338-2", "bw-1266"],
    ask: { message: "Saya mengusulkan sisa uang sewa dikembalikan secara proporsional bila sewa berakhir bukan karena kesalahan saya.", revision: "Jika sewa berakhir sebelum waktunya bukan karena kesalahan {lemah}, {kuat} mengembalikan harga sewa untuk masa yang belum dijalani secara proporsional paling lambat 14 (empat belas) hari." },
  },
  {
    id: "sale-ends-rent",
    kinds: ["RENT"],
    risk: "CAUTION",
    hit: (s) => all(s, /dijual|penjualan|menjual|beralih (?:kepemilikan|kepada)|pemilik baru|dialihkan/iu, /berakhir|\bbatal\b|mengosongkan|diakhiri|gugur/iu) && !/tidak (?:\p{L}+ )?(?:berakhir|mengakhiri|memutus|membatalkan|batal)|tetap berlaku/iu.test(s),
    headline: "Bangunan dijual, sewa ikut berakhir",
    plain: "Tanpa kalimat ini, sewa Anda tetap berjalan meski pemiliknya berganti. Minta dihapus, atau tambahkan ganti rugi dan pengembalian sisa sewa.",
    basis: ["bw-1576"],
    ask: { message: "Saya mengusulkan sewa tetap berjalan sampai masanya selesai walaupun bangunan dijual, supaya usaha dan tempat tinggal saya tidak terganggu.", revision: "Penjualan bangunan kepada pihak lain tidak mengakhiri perjanjian ini. {kuat} memberitahukan adanya perjanjian sewa ini kepada pembeli." },
  },
  {
    id: "tenant-goods-seized",
    kinds: ["RENT"],
    risk: "HIGH_RISK",
    hit: (s, { strong }) => strong.test(s) && any(s, /(?:menyita|menahan|menjual|mengeluarkan|menguasai|melelang)\s+(?:\p{L}+\s+){0,4}barang/iu, /memutus(?:kan)?\s+(?:\p{L}+\s+){0,2}(?:listrik|air)/iu, /mengunci|menggembok/iu) && !/tidak (?:akan )?(?:dapat|boleh|berhak|menahan|menyita|menjual|mengeluarkan|memutus|mengunci)|dilarang/iu.test(s),
    headline: "Barang Anda bisa disita atau tempat dikunci",
    plain: "Pemilik mengambil tindakan sendiri tanpa putusan apa pun. Minta diganti dengan teguran tertulis dan waktu untuk melunasi.",
    basis: ["bw-1550", "bw-1266"],
    ask: { message: "Jika ada tunggakan, saya mengusulkan diselesaikan lewat teguran tertulis dengan waktu untuk melunasi, tanpa menyentuh barang di dalam bangunan.", revision: "Jika {lemah} menunggak, {kuat} memberi teguran tertulis dengan waktu 14 (empat belas) hari untuk melunasi. {kuat} tidak menahan barang {lemah} dan tidak memutus listrik atau air." },
  },
  {
    id: "termination-at-will",
    kinds: ["RENT", "SERVICE", "LOAN", "OTHER"],
    risk: "HIGH_RISK",
    hit: (s, { strong }) => {
      if (!strong.test(s) || !END.test(s) || MUTUAL.test(s) || NOT_ALLOWED.test(s.replace(/tidak (?:dapat|berhak) (?:\p{L}+ ){0,2}(?:menuntut|dikembalikan)/giu, ""))) return false;
      const days = DAYS.exec(s);
      return AT_WILL.test(s) || (/pemberitahuan/iu.test(s) && days !== null && Number(days[1]) <= 7);
    },
    headline: "Pihak lain boleh berhenti kapan saja",
    plain: "Kontrak mengikat Anda, tetapi pihak lain bisa pergi hampir tanpa pemberitahuan. Minta hak yang sama, waktu pemberitahuan yang cukup, dan penggantian untuk yang sudah Anda bayar atau kerjakan.",
    basis: ["bw-1338-2", "bw-1266"],
    ask: { message: "Saya mengusulkan hak mengakhiri perjanjian dibuat sama bagi kedua pihak, dengan pemberitahuan yang cukup dan penyelesaian hak masing-masing.", revision: "Masing-masing pihak dapat mengakhiri perjanjian ini dengan pemberitahuan tertulis paling lambat 60 (enam puluh) hari sebelumnya. Hak dan kewajiban yang sudah berjalan diselesaikan secara proporsional." },
  },
  {
    id: "cancel-without-pay",
    kinds: ["SERVICE", "OTHER"],
    risk: "HIGH_RISK",
    hit: (s, { weak }) => /membatalkan|pembatalan|dibatalkan|menghentikan|penghentian|mengakhiri|pengakhiran/iu.test(s) && (/tidak (?:berhak|dapat|boleh)\s+(?:\p{L}+\s+){0,3}(?:pembayaran|menuntut|kompensasi|ganti rugi|menagih)/iu.test(s) && weak.test(s) || /tanpa (?:kewajiban )?(?:membayar|pembayaran|kompensasi|ganti rugi)|tidak (?:wajib|berkewajiban) membayar/iu.test(s)),
    headline: "Dibatalkan berarti Anda bekerja gratis",
    plain: "Klien boleh membatalkan, tetapi pekerjaan yang sudah berjalan harus dibayar. Minta pembayaran sesuai tahap yang selesai.",
    basis: ["bw-1611"],
    ask: { message: "Pembatalan tentu bisa terjadi. Saya mengusulkan pekerjaan yang sudah selesai saat pembatalan tetap dibayar sesuai tahapnya.", revision: "Jika {kuat} membatalkan pekerjaan, {kuat} membayar seluruh pekerjaan yang telah diselesaikan sampai tanggal pembatalan dan biaya yang sudah dikeluarkan, paling lambat 14 (empat belas) hari." },
  },
  {
    id: "paid-when-satisfied",
    kinds: ["SERVICE", "OTHER"],
    risk: "HIGH_RISK",
    hit: (s) => all(s, /\bpuas\b|kepuasan|sesuai (?:selera|keinginan)/iu, /pembayaran|\bbayar|dibayar|pelunasan|membayar/iu),
    headline: "Dibayar hanya jika klien “merasa puas”",
    plain: "Rasa puas tidak bisa diukur. Minta pembayaran bertahap yang bergantung pada hasil yang bisa diperiksa, misalnya 40% di awal, 30% saat uji coba, dan 30% saat serah terima.",
    basis: ["bw-1256", "bw-1338-3"],
    ask: { message: "Agar jelas bagi kita berdua, saya mengusulkan pembayaran bertahap berdasarkan hasil yang bisa diperiksa, bukan pada kepuasan.", revision: "Pembayaran dilakukan bertahap: 40% saat perjanjian ditandatangani, 30% saat hasil pertama diserahkan, dan 30% saat serah terima. Hasil dianggap diterima jika {kuat} tidak menyampaikan kekurangan tertulis dalam 7 (tujuh) hari." },
  },
  {
    id: "unlimited-revisions",
    kinds: ["SERVICE", "OTHER"],
    risk: "HIGH_RISK",
    hit: (s) => /revisi|perbaikan|perubahan|penambahan/iu.test(s) && /tanpa batas|tidak terbatas|tak terbatas|tidak dibatasi|berapa ?pun|sampai (?:\p{L}+ ){0,3}(?:puas|cukup|setuju|menyetujui)/iu.test(s),
    headline: "Revisi tanpa batas",
    plain: "Pekerjaan Anda tidak pernah selesai selama klien masih meminta perubahan. Batasi, misalnya, dua putaran revisi dan tarif untuk selebihnya.",
    basis: ["bw-1338-3"],
    ask: { message: "Saya ingin hasilnya sesuai harapan. Agar jadwal terjaga, saya mengusulkan dua putaran revisi, dan permintaan di luar daftar fitur dihitung terpisah.", revision: "{lemah} mengerjakan paling banyak 2 (dua) putaran revisi dalam ruang lingkup yang disepakati. Revisi berikutnya dan penambahan di luar ruang lingkup dikerjakan dengan biaya yang disepakati tertulis lebih dahulu." },
  },
  {
    id: "rights-before-payment",
    kinds: ["SERVICE"],
    risk: "HIGH_RISK",
    hit: (s) => all(s, /hak cipta|kekayaan intelektual|kode sumber|hak atas (?:hasil|karya)|hak milik/iu, /beralih|menjadi (?:hak )?milik|dialihkan|mengalihkan|diserahkan/iu) && any(s, /sejak (?:pekerjaan|perjanjian|awal|ditandatangani|dimulai)|sebelum (?:perjanjian|pembayaran)|tanpa (?:syarat|kompensasi|pembayaran)|secara otomatis/iu) && !/setelah (?:\p{L}+ ){0,3}(?:pelunasan|lunas|dibayar|pembayaran)|sejak (?:pelunasan|pembayaran lunas|dilunasi)/iu.test(s),
    headline: "Hak cipta berpindah sebelum Anda dibayar",
    plain: "Kalau pembayaran macet, Anda tidak punya pegangan lagi. Minta hak cipta beralih setelah pelunasan, dan komponen lama Anda cukup dilisensikan.",
    basis: ["uu28-36", "uu28-16"],
    ask: { message: "Saya setuju hak cipta hasil proyek menjadi milik klien. Saya mengusulkan peralihannya terjadi setelah pelunasan, dan komponen yang sudah saya miliki sebelumnya cukup dilisensikan.", revision: "Hak ekonomi atas hasil pekerjaan beralih kepada {kuat} setelah pelunasan. Komponen yang telah dimiliki {lemah} sebelum perjanjian ini tetap milik {lemah}, dan {kuat} mendapat lisensi untuk memakainya dalam hasil pekerjaan." },
  },
  {
    id: "paid-only-at-end",
    kinds: ["SERVICE"],
    risk: "CAUTION",
    hit: (s) => all(s, /pembayaran|dibayar|membayar/iu, /satu kali|sekaligus|seluruhnya|penuh|100\s?%/iu, /(?:setelah|sesudah)\s+(?:\p{L}+\s+){0,4}(?:selesai|serah terima|diterima|diserahkan)/iu),
    headline: "Tidak ada uang muka atau termin",
    plain: "Semua risiko ada pada Anda sampai pekerjaan selesai. Minta uang muka dan pembayaran bertahap.",
    basis: ["bw-1338-3"],
    ask: { message: "Saya mengusulkan ada uang muka dan pembayaran bertahap supaya pekerjaan berjalan lancar bagi kedua pihak.", revision: "Pembayaran dilakukan bertahap: 40% saat perjanjian ditandatangani, 30% saat hasil pertama diserahkan, dan 30% saat serah terima." },
  },
  {
    id: "collateral-becomes-theirs",
    kinds: ["LOAN", "OTHER"],
    risk: "HIGH_RISK",
    hit: (s) => all(s, /jaminan|agunan|\bbpkb\b|sertifikat|barang (?:gadai|jaminan)|kendaraan/iu, /menjadi (?:hak )?milik|beralih (?:\p{L}+ ){0,3}kepada|langsung (?:dimiliki|dijual)|berhak (?:memiliki|menguasai)/iu) && !/tidak (?:\p{L}+ )?(?:menjadi|beralih)/iu.test(s),
    headline: "Barang jaminan langsung menjadi milik pemberi pinjaman",
    plain: "Nilai barang bisa jauh lebih besar dari sisa utang Anda. Untuk barang gadai, syarat seperti ini batal menurut undang-undang. Jaminan seharusnya dijual dengan tata cara yang sah, dan kelebihannya kembali kepada Anda.",
    basis: ["bw-1154"],
    ask: { message: "Saya mengusulkan barang jaminan tidak langsung berpindah milik. Jika saya gagal bayar, barang dijual dengan cara yang sah dan kelebihannya dikembalikan.", revision: "Jika {lemah} tidak melunasi setelah 3 (tiga) teguran tertulis, barang jaminan dijual sesuai peraturan perundang-undangan. Kelebihan hasil penjualan atas sisa utang dikembalikan kepada {lemah}." },
  },
  {
    id: "repossession-at-will",
    kinds: ["LOAN"],
    risk: "HIGH_RISK",
    hit: (s, { strong }) => strong.test(s) && all(s, /mengambil|menarik|menyita|menjual/iu, /kendaraan|motor|mobil|jaminan|agunan|barang/iu, /di mana ?pun|ditentukan sendiri|ditetapkan sendiri|secara paksa|sepihak|kapan saja|sewaktu-waktu|tanpa (?:\p{L}+ ){0,2}(?:pemberitahuan|persetujuan|putusan|izin)/iu) && !/tidak (?:dapat|boleh|berhak|akan)|dilarang/iu.test(s),
    headline: "Barang jaminan bisa diambil dan dijual sepihak",
    plain: "Pemberi pinjaman menentukan sendiri kapan mengambil dan berapa harga jualnya, sehingga Anda bisa kehilangan barang yang nilainya melebihi sisa utang. Minta teguran tertulis, penjualan dengan cara yang sah, dan pengembalian kelebihannya.",
    basis: ["bw-1338-3", "bw-1266"],
    ask: { message: "Saya mengusulkan ada teguran tertulis lebih dahulu, dan penjualan jaminan dilakukan dengan cara yang sah serta harga yang wajar. Kelebihan hasil penjualan dikembalikan kepada saya.", revision: "Jika {lemah} tidak melunasi setelah 3 (tiga) teguran tertulis, barang jaminan dijual sesuai peraturan perundang-undangan. Kelebihan hasil penjualan atas sisa utang dikembalikan kepada {lemah}." },
  },
  {
    id: "debt-shaming",
    kinds: ["LOAN"],
    risk: "HIGH_RISK",
    hit: (s) => /mengumumkan|menyebarkan|mempublikasikan|media sosial|(?:menghubungi|memberitahu(?:kan)?)\s+(?:\p{L}+,?\s+){0,4}(?:keluarga|tetangga|atasan|teman|kerabat|rekan kerja)/iu.test(s) && !/tidak (?:akan |boleh |dapat |berhak )?(?:mengumumkan|menyebarkan|menghubungi|mempublikasikan|memberitahu)|dilarang/iu.test(s),
    headline: "Utang Anda bisa disebarkan ke orang lain",
    plain: "Penagihan seharusnya hanya kepada Anda. Menghubungi keluarga atau atasan dan mengumumkan utang mempermalukan Anda dan membuka data pribadi. Minta dihapus.",
    basis: ["bw-1338-3"],
    ask: { message: "Saya mengusulkan penagihan hanya ditujukan kepada saya, dan data pribadi serta keadaan utang saya tidak dibagikan kepada siapa pun.", revision: "Penagihan hanya ditujukan kepada {lemah}. {kuat} menjaga kerahasiaan data pribadi dan keadaan utang {lemah}." },
  },
  {
    id: "early-payoff-punished",
    kinds: ["LOAN"],
    risk: "CAUTION",
    hit: (s) => all(s, /sebelum (?:waktunya|jatuh tempo|jangka waktu)|lebih (?:awal|cepat)|dipercepat/iu, /melunasi|pelunasan|dilunasi/iu, /tetap (?:\p{L}+ )?(?:membayar|dikenai|dikenakan|dihitung)|denda|penalti|seluruh (?:bunga|jasa)/iu) && !/tidak (?:dikenai|dikenakan|ada)|tanpa (?:denda|penalti)/iu.test(s),
    headline: "Melunasi lebih cepat tidak meringankan Anda",
    plain: "Bunga adalah harga untuk waktu meminjam. Kalau Anda melunasi lebih awal, seharusnya bunga hanya dihitung sampai hari pelunasan.",
    basis: ["bw-1338-3"],
    ask: { message: "Jika saya melunasi lebih awal, saya mengusulkan bunga hanya dihitung sampai tanggal pelunasan.", revision: "{lemah} dapat melunasi pinjaman sebelum jatuh tempo. Bunga hanya dihitung sampai tanggal pelunasan, tanpa denda atau biaya tambahan." },
  },
  {
    id: "high-interest",
    kinds: ["LOAN"],
    risk: "CAUTION",
    hit: (s) => {
      if (!/bunga|jasa (?:pinjaman|sebesar)/iu.test(s) || /tanpa bunga|tidak (?:dikenakan|dikenai|ada) bunga/iu.test(s)) return false;
      const rate = percent(s);
      if (rate === null) return false;
      const perYear = /(?:per|se|setiap)\s?hari|harian/iu.test(s) ? rate * 365 : /(?:per|se|setiap)\s?minggu|mingguan/iu.test(s) ? rate * 52 : /(?:per|se|setiap)\s?bulan|bulanan/iu.test(s) ? rate * 12 : rate;
      return perYear >= 24;
    },
    headline: "Bunganya tinggi kalau dihitung setahun",
    plain: "Kalikan bunga bulanan dengan 12 sebelum setuju: 3% sebulan berarti 36% setahun. Bandingkan dengan pinjaman bank atau koperasi, dan minta tabel angsurannya.",
    basis: ["bw-1338-3"],
    ask: { message: "Saya mengusulkan bunganya diturunkan dan dituliskan sebagai bunga per tahun, disertai tabel angsuran supaya jumlah yang harus saya bayar jelas.", revision: "Pinjaman dikenai bunga tetap sebesar ....% per tahun atas sisa pokok. Tabel angsuran pada Lampiran 1 menjadi bagian dari perjanjian ini." },
  },
  {
    id: "penalty-uncapped",
    risk: "CAUTION",
    hit: (s, { clause }) => all(s, /\bdenda|penalti/iu, /(?:per|se|setiap|tiap|\/)\s?hari|harian/iu, /%|persen|per ?mil|rp\.?\s?\d/iu) && !/paling (?:banyak|tinggi|besar)|maksimal|maksimum|setinggi-tingginya|tidak (?:melebihi|lebih dari)/iu.test(clause),
    headline: "Denda harian tanpa batas atas",
    plain: "Denda ini terus bertambah dan bisa melebihi nilai kontraknya. Minta batas atas, misalnya 5% dari nilai kontrak, dan kecualikan keterlambatan yang disebabkan pihak lain.",
    basis: ["bw-1307", "bw-1309"],
    ask: { message: "Saya setuju ada denda keterlambatan. Saya mengusulkan ada batas atasnya, dan keterlambatan yang bukan karena saya tidak dihitung.", revision: "Denda keterlambatan paling banyak 5% (lima persen) dari nilai perjanjian dan tidak berlaku untuk keterlambatan yang disebabkan oleh {kuat} atau keadaan memaksa." },
  },
  {
    id: "liability-unlimited",
    risk: "CAUTION",
    hit: (s, { weak }) => weak.test(s) && all(s, /bertanggung jawab|menanggung|mengganti|ganti rugi|membebaskan/iu, /tanpa batas|tidak terbatas|tak terbatas|tidak langsung|kehilangan keuntungan|segala (?:bentuk )?(?:kerugian|tuntutan)/iu) && !/tidak bertanggung jawab|tidak (?:wajib )?menanggung/iu.test(s),
    headline: "Tanggung jawab Anda tidak dibatasi",
    plain: "Kerugian yang bisa ditagihkan jauh melebihi nilai kontrak. Batasi pada kerugian langsung dan sebesar nilai yang sudah dibayar.",
    basis: ["bw-1247", "bw-1248"],
    ask: { message: "Saya bertanggung jawab atas pekerjaan saya. Agar seimbang, saya mengusulkan tanggung jawabnya terbatas pada kerugian langsung dan paling banyak sebesar nilai kontrak.", revision: "Tanggung jawab {lemah} terbatas pada kerugian langsung yang disebabkan oleh kelalaiannya dan paling banyak sebesar nilai perjanjian yang telah dibayar." },
  },
  {
    id: "terms-changed-at-will",
    risk: "HIGH_RISK",
    hit: (s, { strong }) => strong.test(s) && all(s, /mengubah|merubah|menambah|mengganti|menetapkan/iu, /perjanjian|ketentuan|syarat|peraturan|\bisi\b/iu) && AT_WILL.test(s) && !NOT_ALLOWED.test(s.replace(/tanpa (?:memerlukan )?persetujuan (?:dari )?\p{L}+/giu, "")) && !/jabatan|lokasi|harga sewa/iu.test(s),
    headline: "Isi kontrak bisa diubah sepihak",
    plain: "Yang Anda tanda tangani hari ini bisa berbeda besok. Perubahan seharusnya hanya berlaku kalau Anda juga menandatanganinya.",
    basis: ["bw-1338-2"],
    ask: { message: "Saya mengusulkan perubahan isi perjanjian hanya berlaku setelah disetujui tertulis oleh kedua pihak.", revision: "Perubahan atas perjanjian ini hanya sah jika dibuat tertulis dan ditandatangani oleh kedua belah pihak." },
  },
  {
    id: "right-to-sue-waived",
    risk: "HIGH_RISK",
    hit: (s) => any(s, /melepaskan\s+(?:\p{L}+\s+){0,3}(?:hak|tuntutan|gugatan)/iu, /tidak (?:akan|dapat|berhak|boleh)\s+(?:\p{L}+\s+){0,2}(?:menggugat|mengajukan (?:gugatan|tuntutan|keberatan)|menuntut (?:secara hukum|di pengadilan|apa ?pun))/iu) && !/12(?:66|67)|pembayaran atas pekerjaan/iu.test(s),
    headline: "Anda diminta melepaskan hak menuntut",
    plain: "Kalau pihak lain melanggar kontrak, Anda sudah berjanji untuk diam. Minta kalimat ini dihapus.",
    basis: ["bw-1338-3"],
    ask: { message: "Saya mengusulkan ketentuan yang melepaskan hak untuk menuntut dihapus, supaya kedua pihak sama-sama terlindungi.", revision: "Setiap perselisihan diselesaikan dahulu secara musyawarah. Hak masing-masing pihak untuk menempuh jalur hukum tidak berkurang." },
  },
  {
    id: "court-skipped",
    risk: "CAUTION",
    hit: (s) => /12(?:66|67)/u.test(s) && /mengesampingkan|mengenyampingkan|tidak memberlakukan|melepaskan|menyampingkan/iu.test(s),
    headline: "Pasal 1266 KUHPerdata dikesampingkan",
    plain: "Artinya kontrak bisa dibatalkan tanpa putusan pengadilan. Rumusan ini umum dan berlaku untuk kedua pihak, tetapi pastikan ada teguran tertulis dan waktu untuk memperbaiki dulu.",
    basis: ["bw-1266"],
    ask: { message: "Saya mengusulkan ada teguran tertulis dan waktu untuk memperbaiki sebelum perjanjian dapat diakhiri.", revision: "Perjanjian dapat diakhiri jika salah satu pihak tetap tidak memenuhi kewajibannya dalam 14 (empat belas) hari setelah teguran tertulis." },
  },
  {
    id: "renews-by-itself",
    risk: "CAUTION",
    hit: (s) => all(s, /diperpanjang|perpanjangan|memperpanjang/iu, /otomatis|dengan sendirinya/iu) && !/tidak (?:\p{L}+ )?(?:otomatis|diperpanjang)/iu.test(s),
    headline: "Kontrak diperpanjang dengan sendirinya",
    plain: "Kalau Anda lupa memberi tahu, Anda terikat lagi. Minta perpanjangan hanya terjadi dengan persetujuan tertulis.",
    basis: ["bw-1338-1"],
    ask: { message: "Saya mengusulkan perpanjangan disepakati tertulis lebih dahulu, bukan otomatis.", revision: "Perjanjian ini dapat diperpanjang dengan persetujuan tertulis kedua belah pihak paling lambat 30 (tiga puluh) hari sebelum berakhir." },
  },
  {
    id: "one-side-decides",
    risk: "CAUTION",
    hit: (s, { strong }) => strong.test(s) && /(?:keputusan|penilaian|penafsiran|perhitungan)\s+(?:\p{L}+\s+){0,4}(?:mutlak|final|mengikat|tidak dapat diganggu gugat)/iu.test(s) && !/pengadilan|hakim|arbitrase|pihak ketiga|kedua belah/iu.test(s),
    headline: "Satu pihak menjadi penentu tunggal",
    plain: "Kalau ada perbedaan pendapat, pihak lain yang memutuskan. Minta penilaian bersama atau pihak ketiga yang netral.",
    basis: ["bw-1338-3"],
    ask: { message: "Saya mengusulkan perbedaan pendapat dinilai bersama, dan jika tidak sepakat diserahkan kepada pihak ketiga yang netral.", revision: "Penilaian dilakukan bersama oleh kedua belah pihak. Jika tidak tercapai kesepakatan, penilaian diserahkan kepada pihak ketiga yang disetujui bersama." },
  },
  {
    id: "left-blank",
    risk: "CAUTION",
    hit: (s) => /\.{5,}|_{4,}|…{2,}/u.test(s),
    headline: "Masih ada bagian yang kosong",
    plain: "Jangan tanda tangan selama ada titik-titik yang belum diisi, karena isinya bisa ditambahkan belakangan. Isi atau coret bersama, lalu paraf.",
    basis: ["bw-1320"],
    ask: { message: "Masih ada bagian yang belum terisi di pasal ini. Bisakah dilengkapi lebih dahulu sebelum saya tanda tangani?", revision: "Bagian yang kosong diisi lengkap, dan setiap coretan diparaf oleh kedua belah pihak." },
  },
];

export const fill = (text: string, roles: Roles): string => text.replaceAll("{kuat}", roles.strong).replaceAll("{lemah}", roles.weak);
export function askOf(id: string, roles: Roles): Ask {
  const rule = RULES.find((one) => one.id === id);
  if (!rule) throw new Error(`There is no rule ${id}`);
  return { message: fill(rule.ask.message, roles), revision: fill(rule.ask.revision, roles) };
}
