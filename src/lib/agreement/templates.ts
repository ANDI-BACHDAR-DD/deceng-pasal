import { addDays, addMonths, count, longDate, rupiah, rupiahInWords, weekday } from "@/lib/words";
import { gap, orGap, type Agreement, type Party } from "./model";

export type Values = Record<string, string>;
type Shared = { id: string; label: string; hint?: string; /** Fills the field in the example. */ example: string; /** What stands there at the start. */ start?: string; /** Only shown if another field has this value. */ when?: [string, string]; wide?: boolean };
export type Field =
  | (Shared & { type: "text" | "lines" | "money" | "date" })
  | (Shared & { type: "number"; min: number; max: number; unit: string })
  | (Shared & { type: "choice"; options: readonly (readonly [string, string])[] });
export type Section = { title: string; fields: readonly Field[] };
export type Template = { id: string; name: string; use: string; title: string; roles: readonly [string, string]; hint?: string; sections: readonly Section[]; clauses: (read: Reader) => Agreement["clauses"] };

/** Reads typed values for the text of a clause. What is empty becomes a gap with the name of its field. */
export type Reader = {
  text: (id: string) => string;
  /** One line of the field for each entry, lettered. */
  list: (id: string) => string[];
  money: (id: string) => string;
  amount: (id: string) => number | null;
  days: (id: string, unit?: string) => string;
  number: (id: string) => number | null;
  date: (id: string) => string;
  raw: (id: string) => string;
};

export const amountOf = (value: string): number | null => {
  const digits = value.replace(/\D/g, "");
  return digits === "" || digits.length > 14 ? null : Number(digits);
};
export const visible = (field: Field, values: Values): boolean => !field.when || (values[field.when[0]] ?? "") === field.when[1];

function readerFor(template: Template, values: Values): Reader {
  const fields = new Map(template.sections.flatMap((section) => section.fields).map((field) => [field.id, field]));
  const label = (id: string) => (fields.get(id)?.label ?? id).toLowerCase();
  const raw = (id: string) => (values[id] ?? "").trim();
  const number = (id: string) => (/^\d{1,4}$/.test(raw(id)) ? Number(raw(id)) : null);
  return {
    raw,
    number,
    text: (id) => orGap(raw(id).replace(/\s+/g, " "), label(id)),
    list: (id) => {
      const lines = raw(id).split("\n").map((line) => line.replace(/^\s*(?:[-•*]|\w{1,2}[.)])\s+/, "").trim().replace(/[.;,]$/, "")).filter(Boolean);
      return (lines.length > 0 ? lines : [gap(label(id))]).map((line, index, all) => `${String.fromCharCode(97 + (index % 26))}. ${line}${index === all.length - 1 ? "." : ";"}`);
    },
    amount: (id) => amountOf(raw(id)),
    money: (id) => {
      const amount = amountOf(raw(id));
      return amount ? rupiahInWords(amount) : gap(label(id));
    },
    days: (id, unit = "hari") => {
      const value = number(id);
      return value === null ? gap(label(id)) : count(value, unit);
    },
    date: (id) => longDate(raw(id)) ?? gap(label(id)),
  };
}

const LATE: Field[] = [
  { id: "late", type: "choice", label: "Denda keterlambatan", options: [["yes", "0,1% per hari, paling banyak 5%"], ["no", "Tanpa denda"]], start: "yes", example: "yes", wide: true },
];
const change = { title: "Perubahan", paragraphs: ["Perubahan dan penambahan atas perjanjian ini hanya sah jika dibuat tertulis dan ditandatangani oleh kedua belah pihak."] };
const force = { title: "Keadaan memaksa", paragraphs: ["(1) Tidak ada pihak yang dianggap lalai jika kewajibannya terhalang oleh keadaan di luar kendalinya, seperti bencana alam, kebakaran, wabah, atau kebijakan pemerintah.", "(2) Pihak yang terhalang memberitahukannya secara tertulis paling lambat 7 (tujuh) hari sejak keadaan itu terjadi, dan kedua belah pihak menyepakati jadwal yang baru."] };
const dispute = (read: Reader) => ({ title: "Penyelesaian perselisihan", paragraphs: ["(1) Perselisihan diselesaikan dahulu secara musyawarah dalam waktu 30 (tiga puluh) hari.", `(2) Jika musyawarah tidak mencapai mufakat, kedua belah pihak memilih Pengadilan Negeri ${read.text("court")}.`] });

const freelance: Template = {
  id: "freelance",
  name: "Kerja freelance",
  use: "Proyek jasa dengan termin, batas revisi, dan hak cipta yang jelas",
  title: "PERJANJIAN KERJA FREELANCE",
  roles: ["Klien", "Pelaksana"],
  sections: [
    {
      title: "Pekerjaan",
      fields: [
        { id: "work", type: "text", label: "Nama pekerjaan", example: "pembuatan situs web toko daring", wide: true },
        { id: "scope", type: "lines", label: "Hasil yang diserahkan", hint: "Satu hasil per baris", example: "Halaman utama dan katalog produk\nKeranjang belanja dan pembayaran\nHalaman pengelola\nPanduan pemakaian dalam bentuk PDF", wide: true },
        { id: "duration", type: "number", label: "Lama pengerjaan", unit: "hari kalender", min: 1, max: 730, start: "45", example: "45" },
        { id: "revisions", type: "number", label: "Revisi yang termasuk", unit: "putaran", min: 0, max: 20, start: "2", example: "2" },
      ],
    },
    {
      title: "Pembayaran",
      fields: [
        { id: "fee", type: "money", label: "Biaya pekerjaan", example: "18000000" },
        { id: "terms", type: "choice", label: "Termin", options: [["40-30-30", "40% di awal, 30% hasil pertama, 30% serah terima"], ["50-50", "50% di awal, 50% serah terima"], ["30-70", "30% di awal, 70% serah terima"]], start: "40-30-30", example: "40-30-30", wide: true },
        { id: "due", type: "number", label: "Batas pembayaran", unit: "hari setelah tagihan", min: 1, max: 60, start: "7", example: "7" },
        ...LATE,
      ],
    },
    { title: "Setelah selesai", fields: [{ id: "warranty", type: "number", label: "Garansi perbaikan", unit: "hari", min: 0, max: 365, start: "30", example: "30" }, { id: "secret", type: "number", label: "Kerahasiaan setelah berakhir", unit: "bulan", min: 1, max: 60, start: "12", example: "12" }] },
  ],
  clauses: (read) => {
    const revisions = read.number("revisions");
    const warranty = read.number("warranty");
    const fee = read.amount("fee");
    const shares = (read.raw("terms") || "40-30-30").split("-").map(Number);
    const moments = shares.length === 3 ? ["saat perjanjian ini ditandatangani", "saat hasil pertama diserahkan", "saat serah terima seluruh hasil"] : ["saat perjanjian ini ditandatangani", "saat serah terima seluruh hasil"];
    // The last instalment takes what rounding left over, so that the parts always add up to the fee.
    const parts = fee === null ? null : shares.map((share, index) => (index < shares.length - 1 ? Math.round((fee * share) / 100) : fee - shares.slice(0, -1).reduce((sum, one) => sum + Math.round((fee * one) / 100), 0)));
    return [
      { title: "Ruang lingkup pekerjaan", paragraphs: [`(1) Pihak Kedua mengerjakan ${read.text("work")} untuk Pihak Pertama.`, "(2) Hasil yang diserahkan adalah:", ...read.list("scope"), "(3) Pekerjaan di luar daftar ini dikerjakan setelah biaya dan waktunya disepakati tertulis."] },
      { title: "Waktu pengerjaan", paragraphs: [`(1) Pekerjaan diselesaikan dalam ${read.days("duration", "hari kalender")} sejak pembayaran pertama diterima dan seluruh bahan dari Pihak Pertama lengkap.`, "(2) Keterlambatan bahan atau tanggapan dari Pihak Pertama menambah waktu pengerjaan selama jumlah hari keterlambatannya."] },
      { title: "Biaya dan pembayaran", paragraphs: [`(1) Biaya pekerjaan adalah ${read.money("fee")}.`, "(2) Pembayaran dilakukan bertahap:", ...shares.map((share, index) => `${String.fromCharCode(97 + index)}. ${share}%${parts ? ` atau ${rupiah(parts[index]!)}` : ""} ${moments[index]}${index === shares.length - 1 ? "." : ";"}`), `(3) Setiap tahap dibayar paling lambat ${read.days("due")} setelah tagihan diterima.`] },
      { title: "Penerimaan hasil dan revisi", paragraphs: [`(1) ${revisions === 0 ? "Biaya pekerjaan tidak mencakup revisi. Revisi dikerjakan dengan biaya yang disepakati tertulis lebih dahulu." : `Biaya pekerjaan mencakup paling banyak ${read.days("revisions", "putaran")} revisi dalam ruang lingkup Pasal 1. Revisi berikutnya dikerjakan dengan biaya yang disepakati tertulis lebih dahulu.`}`, "(2) Pihak Pertama memeriksa hasil dalam 7 (tujuh) hari setelah diserahkan. Jika tidak ada kekurangan yang disampaikan tertulis dalam waktu itu, hasil dianggap diterima."] },
      ...(read.raw("late") === "no" ? [] : [{ title: "Keterlambatan", paragraphs: ["(1) Pihak yang terlambat memenuhi kewajibannya membayar denda 0,1% (nol koma satu persen) per hari dari nilai tahap yang terlambat, paling banyak 5% (lima persen) dari biaya pekerjaan.", "(2) Denda ini berlaku sama bagi kedua belah pihak dan tidak dikenakan untuk keterlambatan yang disebabkan oleh pihak lainnya."] }]),
      { title: "Hak cipta", paragraphs: ["(1) Hak ekonomi atas hasil pekerjaan beralih kepada Pihak Pertama setelah pelunasan.", "(2) Komponen yang telah dimiliki Pihak Kedua sebelum perjanjian ini tetap milik Pihak Kedua. Pihak Pertama mendapat lisensi untuk memakainya sebagai bagian dari hasil pekerjaan tanpa batas waktu.", "(3) Pihak Kedua dapat menampilkan hasil pekerjaan dalam portofolionya, kecuali bagian yang bersifat rahasia."] },
      ...(warranty === 0 ? [] : [{ title: "Garansi", paragraphs: [`Pihak Kedua memperbaiki kesalahan pada hasil pekerjaan yang ditemukan dalam ${read.days("warranty")} setelah serah terima tanpa biaya. Garansi tidak mencakup penambahan baru dan perubahan yang dilakukan pihak lain.`] }]),
      { title: "Kerahasiaan", paragraphs: [`Kedua belah pihak menjaga kerahasiaan informasi pihak lainnya selama perjanjian berlaku dan ${read.days("secret", "bulan")} setelah perjanjian berakhir.`] },
      { title: "Pembatalan", paragraphs: ["(1) Masing-masing pihak dapat mengakhiri perjanjian ini dengan pemberitahuan tertulis paling lambat 14 (empat belas) hari sebelumnya.", "(2) Pihak Pertama membayar seluruh pekerjaan yang telah diselesaikan sampai tanggal pengakhiran. Pihak Kedua menyerahkan hasil yang telah dibayar dan mengembalikan pembayaran untuk pekerjaan yang belum dikerjakan."] },
      force,
      change,
      dispute(read),
    ];
  },
};

const RENT_TERMS = { month: "bulan", year: "tahun" } as const;
const rent: Template = {
  id: "sewa",
  name: "Sewa properti atau kos",
  use: "Rumah, kos, atau ruko dengan deposit yang punya batas waktu kembali",
  title: "PERJANJIAN SEWA MENYEWA",
  roles: ["Pemilik", "Penyewa"],
  sections: [
    {
      title: "Tempat yang disewa",
      fields: [
        { id: "kind", type: "choice", label: "Jenis", options: [["satu unit rumah", "Rumah"], ["satu kamar kos", "Kamar kos"], ["satu unit ruko", "Ruko"], ["satu unit apartemen", "Apartemen"]], start: "satu kamar kos", example: "satu kamar kos" },
        { id: "purpose", type: "choice", label: "Dipakai untuk", options: [["tempat tinggal", "Tempat tinggal"], ["usaha", "Usaha"], ["tempat tinggal dan usaha", "Keduanya"]], start: "tempat tinggal", example: "tempat tinggal" },
        { id: "address", type: "text", label: "Alamat tempat", example: "Jalan Contoh Nomor 12, Depok, Sleman, Daerah Istimewa Yogyakarta", wide: true },
        { id: "facilities", type: "lines", label: "Fasilitas yang disertakan", hint: "Satu per baris", example: "Tempat tidur dan lemari\nMeja dan kursi\nAir dan internet", wide: true },
      ],
    },
    {
      title: "Masa dan harga sewa",
      fields: [
        { id: "start", type: "date", label: "Mulai sewa", example: "2027-02-01" },
        { id: "months", type: "number", label: "Lama sewa", unit: "bulan", min: 1, max: 120, start: "12", example: "12" },
        { id: "price", type: "money", label: "Harga sewa", example: "1500000" },
        { id: "per", type: "choice", label: "Dibayar setiap", options: [["month", "Bulan"], ["year", "Tahun"]], start: "month", example: "month" },
        { id: "deposit", type: "money", label: "Uang jaminan", hint: "Kosongkan kalau tidak ada", example: "1500000" },
        { id: "back", type: "number", label: "Uang jaminan kembali dalam", unit: "hari", min: 1, max: 60, start: "14", example: "14" },
      ],
    },
    { title: "Pengakhiran", fields: [{ id: "notice", type: "number", label: "Pemberitahuan sebelum berhenti", unit: "hari", min: 14, max: 180, start: "60", example: "30" }] },
  ],
  clauses: (read) => {
    const months = read.number("months");
    const start = read.raw("start");
    const next = months ? addMonths(start, months) : null;
    const end = next && addDays(next, -1);
    const per = read.raw("per") === "year" ? RENT_TERMS.year : RENT_TERMS.month;
    return [
      { title: "Objek sewa", paragraphs: [`(1) Pihak Pertama menyewakan kepada Pihak Kedua ${read.text("kind")} di ${read.text("address")}, untuk dipakai sebagai ${read.text("purpose")}.`, ...(read.raw("facilities") ? ["(2) Sewa mencakup fasilitas berikut:", ...read.list("facilities")] : []), `(${read.raw("facilities") ? 3 : 2}) Keadaan tempat dan fasilitas dicatat dan difoto bersama pada hari serah terima. Catatan itu menjadi bagian dari perjanjian ini.`] },
      { title: "Jangka waktu", paragraphs: [`(1) Sewa berlaku selama ${read.days("months", "bulan")}, sejak ${read.date("start")} sampai dengan ${longDate(end ?? "") ?? gap("tanggal berakhir")}.`, "(2) Sewa dapat diperpanjang dengan persetujuan tertulis kedua belah pihak paling lambat 30 (tiga puluh) hari sebelum berakhir."] },
      { title: "Harga sewa", paragraphs: [`(1) Harga sewa adalah ${read.money("price")} setiap ${per}, dibayar di muka paling lambat hari ke-5 (lima) setiap ${per} sewa dengan bukti pembayaran.`, "(2) Harga sewa tidak berubah selama masa sewa. Harga untuk masa perpanjangan disepakati tertulis oleh kedua belah pihak."] },
      ...(read.amount("deposit") ? [{ title: "Uang jaminan", paragraphs: [`(1) Pihak Kedua menyerahkan uang jaminan sebesar ${read.money("deposit")} pada saat serah terima.`, `(2) Pihak Pertama mengembalikan uang jaminan paling lambat ${read.days("back")} setelah masa sewa berakhir. Potongan hanya untuk tunggakan dan kerusakan akibat kelalaian Pihak Kedua, disertai rincian biaya dan foto.`] }] : []),
      { title: "Perawatan dan perbaikan", paragraphs: ["(1) Pihak Kedua melakukan perawatan harian dan memperbaiki kerusakan akibat kelalaiannya.", "(2) Pihak Pertama memperbaiki atap, dinding, saluran air, instalasi listrik, dan bagian bangunan lainnya paling lambat 7 (tujuh) hari setelah diberitahu."] },
      { title: "Tagihan", paragraphs: ["Pihak Kedua membayar tagihan listrik, air, dan iuran lingkungan sesuai pemakaiannya selama masa sewa, kecuali yang sudah termasuk dalam fasilitas. Pajak atas bangunan ditanggung oleh Pihak Pertama."] },
      { title: "Ketenangan dan pemeriksaan", paragraphs: ["(1) Pihak Kedua memakai tempat ini dengan tenang selama masa sewa.", "(2) Pihak Pertama dapat memeriksa tempat ini dengan pemberitahuan paling lambat 24 (dua puluh empat) jam sebelumnya dan pada waktu yang disepakati, kecuali dalam keadaan darurat."] },
      { title: "Larangan", paragraphs: ["Tanpa persetujuan tertulis Pihak Pertama, Pihak Kedua tidak mengubah bentuk bangunan dan tidak menyewakan kembali tempat ini kepada orang lain."] },
      { title: "Pengakhiran", paragraphs: [`(1) Masing-masing pihak dapat mengakhiri sewa sebelum waktunya dengan pemberitahuan tertulis paling lambat ${read.days("notice")} sebelumnya.`, "(2) Harga sewa untuk masa yang belum dijalani dikembalikan secara proporsional paling lambat 14 (empat belas) hari setelah sewa berakhir.", "(3) Penjualan tempat ini kepada pihak lain tidak mengakhiri sewa."] },
      force,
      change,
      dispute(read),
    ];
  },
};

const loan: Template = {
  id: "pinjaman",
  name: "Pinjam meminjam",
  use: "Pinjaman pribadi atau usaha dengan jadwal angsuran yang pasti",
  title: "SURAT PERJANJIAN PINJAM MEMINJAM",
  roles: ["Pemberi Pinjaman", "Penerima Pinjaman"],
  sections: [
    {
      title: "Pinjaman",
      fields: [
        { id: "amount", type: "money", label: "Jumlah pinjaman", example: "12000000" },
        { id: "purpose", type: "text", label: "Tujuan pinjaman", example: "modal usaha warung makan" },
        { id: "handover", type: "date", label: "Tanggal uang diserahkan", example: "2027-01-15" },
        { id: "method", type: "choice", label: "Cara penyerahan", options: [["melalui transfer bank", "Transfer bank"], ["secara tunai dengan kuitansi", "Tunai dengan kuitansi"]], start: "melalui transfer bank", example: "melalui transfer bank" },
      ],
    },
    {
      title: "Pengembalian",
      fields: [
        { id: "plan", type: "choice", label: "Cara mengembalikan", options: [["monthly", "Angsuran bulanan"], ["once", "Sekaligus di akhir"]], start: "monthly", example: "monthly" },
        { id: "months", type: "number", label: "Jangka waktu", unit: "bulan", min: 1, max: 240, start: "12", example: "12" },
        { id: "day", type: "number", label: "Jatuh tempo setiap tanggal", unit: "", min: 1, max: 28, start: "15", example: "15", when: ["plan", "monthly"] },
        { id: "rate", type: "number", label: "Bunga", unit: "% per tahun", min: 0, max: 100, start: "0", example: "6", hint: "Isi 0 untuk pinjaman tanpa bunga" },
        ...LATE,
      ],
    },
    { title: "Jaminan", fields: [{ id: "collateral", type: "text", label: "Barang jaminan", hint: "Kosongkan kalau tanpa jaminan", example: "sepeda motor contoh tahun 2022 dengan nomor polisi AB 0000 XX", wide: true }] },
  ],
  clauses: (read) => {
    const amount = read.amount("amount");
    const months = read.number("months");
    const rate = read.number("rate") ?? 0;
    const due = months ? addMonths(read.raw("handover"), months) : null;
    const each = amount && months ? Math.floor(amount / months) : null;
    const last = amount && months && each !== null ? amount - each * (months - 1) : null;
    const once = read.raw("plan") === "once";
    return [
      { title: "Jumlah pinjaman", paragraphs: [`(1) Pihak Pertama meminjamkan uang sebesar ${read.money("amount")} kepada Pihak Kedua untuk ${read.text("purpose")}.`, `(2) Uang diserahkan ${read.text("method")} pada ${read.date("handover")}. Bukti penyerahan menjadi bagian dari perjanjian ini.`] },
      { title: "Bunga", paragraphs: [rate === 0 ? "Pinjaman ini diberikan tanpa bunga dan tanpa biaya tambahan." : `Pinjaman ini dikenai bunga tetap ${rate}% per tahun yang dihitung dari sisa pokok. Tidak ada biaya lain di luar bunga ini.`] },
      once
        ? { title: "Pengembalian", paragraphs: [`Pihak Kedua mengembalikan seluruh pinjaman${rate === 0 ? "" : " beserta bunganya"} sekaligus paling lambat ${longDate(due ?? "") ?? gap("tanggal jatuh tempo")}. Pihak Pertama memberikan tanda terima.`] }
        : { title: "Pengembalian", paragraphs: [`(1) Pihak Kedua mengangsur selama ${read.days("months", "bulan")}, setiap tanggal ${read.number("day") ?? gap("jatuh tempo setiap tanggal")}, mulai bulan setelah uang diserahkan.`, `(2) Angsuran pokok adalah ${each ? rupiahInWords(each) : gap("angsuran pokok")} setiap bulan${last !== null && each !== null && last !== each ? `, dan ${rupiahInWords(last)} pada bulan terakhir` : ""}${rate === 0 ? "" : ", ditambah bunga bulan itu atas sisa pokok"}.`, "(3) Pihak Pertama memberikan tanda terima untuk setiap pembayaran."] },
      { title: "Pelunasan lebih awal", paragraphs: [`Pihak Kedua dapat melunasi pinjaman sebelum jatuh tempo${rate === 0 ? "" : ". Bunga hanya dihitung sampai tanggal pelunasan"}, tanpa denda atau biaya tambahan.`] },
      { title: "Keterlambatan", paragraphs: ["(1) Jika Pihak Kedua terlambat membayar, Pihak Pertama memberi teguran tertulis dan kedua belah pihak membicarakan jadwal yang baru.", read.raw("late") === "no" ? "(2) Keterlambatan tidak dikenakan denda." : "(2) Keterlambatan lebih dari 7 (tujuh) hari dikenakan denda 0,1% (nol koma satu persen) per hari dari angsuran yang terlambat, paling banyak 5% (lima persen) dari angsuran itu."] },
      ...(read.raw("collateral") ? [{ title: "Jaminan", paragraphs: [`(1) Pihak Kedua memberikan jaminan berupa ${read.text("collateral")}. Barang itu tetap milik Pihak Kedua.`, "(2) Jika Pihak Kedua tidak melunasi setelah 3 (tiga) teguran tertulis, barang jaminan dijual sesuai peraturan perundang-undangan. Kelebihan hasil penjualan atas sisa utang dikembalikan kepada Pihak Kedua.", "(3) Pihak Pertama mengembalikan barang jaminan dan dokumennya pada hari pinjaman lunas."] }] : []),
      { title: "Penagihan dan kerahasiaan", paragraphs: ["Penagihan hanya ditujukan kepada Pihak Kedua. Kedua belah pihak menjaga kerahasiaan data pribadi pihak lainnya."] },
      change,
      dispute(read),
    ];
  },
};

const sale: Template = {
  id: "jual-beli",
  name: "Jual beli",
  use: "Kendaraan, barang elektronik, atau barang lain yang nilainya besar",
  title: "PERJANJIAN JUAL BELI",
  roles: ["Penjual", "Pembeli"],
  hint: "Jual beli tanah dan bangunan memerlukan akta dari Pejabat Pembuat Akta Tanah (PPAT). Templat ini untuk barang bergerak.",
  sections: [
    {
      title: "Barang",
      fields: [
        { id: "item", type: "text", label: "Nama barang", example: "satu unit laptop bekas", wide: true },
        { id: "details", type: "lines", label: "Ciri dan kelengkapan", hint: "Satu per baris, misalnya nomor seri", example: "Merek dan tipe: Contoh X14\nNomor seri: CTH-0001-2027\nKelengkapan: pengisi daya dan kotak", wide: true },
        { id: "condition", type: "text", label: "Keadaan dan cacat yang diketahui", example: "berfungsi baik, dengan goresan kecil di sudut kiri layar", wide: true },
      ],
    },
    {
      title: "Harga dan penyerahan",
      fields: [
        { id: "price", type: "money", label: "Harga", example: "7500000" },
        { id: "pay", type: "choice", label: "Pembayaran", options: [["full", "Lunas saat penyerahan"], ["down", "Uang muka, lalu pelunasan"]], start: "full", example: "down" },
        { id: "down", type: "money", label: "Uang muka", example: "1500000", when: ["pay", "down"] },
        { id: "handover", type: "date", label: "Tanggal penyerahan", example: "2027-01-20" },
        { id: "where", type: "text", label: "Tempat penyerahan", example: "alamat Pembeli di Bantul" },
        { id: "check", type: "number", label: "Waktu mencoba barang", unit: "hari", min: 0, max: 90, start: "7", example: "7" },
      ],
    },
  ],
  clauses: (read) => {
    const price = read.amount("price");
    const down = read.amount("down");
    const rest = price && down && down < price ? rupiahInWords(price - down) : gap("sisa harga");
    return [
      { title: "Barang yang dijual", paragraphs: [`(1) Pihak Pertama menjual kepada Pihak Kedua ${read.text("item")} dengan ciri dan kelengkapan berikut:`, ...read.list("details"), `(2) Keadaan barang pada saat perjanjian ini dibuat adalah ${read.text("condition")}.`] },
      { title: "Harga dan pembayaran", paragraphs: [`(1) Harga barang adalah ${read.money("price")}.`, read.raw("pay") === "down" ? `(2) Pihak Kedua membayar uang muka ${read.money("down")} saat perjanjian ini ditandatangani, dan sisanya ${rest} saat barang diserahkan.` : "(2) Harga dibayar lunas saat barang diserahkan.", "(3) Pihak Pertama memberikan kuitansi untuk setiap pembayaran."] },
      { title: "Penyerahan", paragraphs: [`(1) Barang dan seluruh dokumennya diserahkan pada ${read.date("handover")} di ${read.text("where")}.`, "(2) Hak milik dan risiko atas barang beralih kepada Pihak Kedua sejak barang diserahkan dan harga dilunasi."] },
      { title: "Jaminan penjual", paragraphs: ["Pihak Pertama menjamin bahwa barang ini miliknya yang sah, tidak sedang menjadi jaminan utang, tidak dalam sengketa, dan tidak berasal dari tindak pidana. Pihak Pertama menanggung akibatnya jika jaminan ini tidak benar."] },
      { title: "Cacat barang", paragraphs: [read.number("check") === 0 ? "Pihak Kedua telah memeriksa barang dan menerimanya dalam keadaan seperti yang disebut dalam Pasal 1. Cacat tersembunyi yang tidak diberitahukan tetap menjadi tanggung jawab Pihak Pertama." : `(1) Pihak Kedua dapat memeriksa dan mencoba barang selama ${read.days("check")} setelah penyerahan.`, ...(read.number("check") === 0 ? [] : ["(2) Jika ditemukan cacat yang tidak disebut dalam Pasal 1, Pihak Kedua dapat meminta perbaikan, pengurangan harga, atau pengembalian barang dengan uang kembali."])] },
      { title: "Pembatalan", paragraphs: [`Jika barang tidak diserahkan pada waktunya, Pihak Pertama mengembalikan seluruh uang yang telah diterima paling lambat 7 (tujuh) hari.${read.raw("pay") === "down" ? " Jika Pihak Kedua membatalkan pembelian, uang muka dikembalikan setelah dikurangi biaya yang nyata dan dibuktikan." : ""}`] },
      change,
      dispute(read),
    ];
  },
};

const nda: Template = {
  id: "nda",
  name: "Kerahasiaan (NDA)",
  use: "Sebelum membagikan ide, data, atau rencana usaha",
  title: "PERJANJIAN KERAHASIAAN",
  roles: ["Pemberi Informasi", "Penerima Informasi"],
  sections: [
    {
      title: "Informasi",
      fields: [
        { id: "mode", type: "choice", label: "Siapa yang membagikan informasi", options: [["both", "Kedua pihak"], ["one", "Pihak Pertama saja"]], start: "both", example: "both" },
        { id: "purpose", type: "text", label: "Tujuan berbagi informasi", example: "membahas kerja sama pengembangan aplikasi kasir", wide: true },
        { id: "kinds", type: "lines", label: "Informasi yang dirahasiakan", hint: "Satu per baris", example: "Rencana usaha dan data keuangan\nDaftar pelanggan dan pemasok\nRancangan, kode sumber, dan dokumen teknis", wide: true },
      ],
    },
    { title: "Masa berlaku", fields: [{ id: "months", type: "number", label: "Kerahasiaan berlaku selama", unit: "bulan", min: 1, max: 120, start: "24", example: "24" }, { id: "back", type: "number", label: "Informasi dikembalikan dalam", unit: "hari", min: 1, max: 60, start: "14", example: "14" }] },
  ],
  clauses: (read) => {
    const both = read.raw("mode") !== "one";
    const giver = both ? "Pihak yang memberikan informasi" : "Pihak Pertama";
    const taker = both ? "Pihak yang menerima informasi" : "Pihak Kedua";
    return [
      { title: "Tujuan", paragraphs: [`${both ? "Kedua belah pihak saling membagikan" : "Pihak Pertama membagikan"} informasi rahasia hanya untuk ${read.text("purpose")}.`] },
      { title: "Informasi rahasia", paragraphs: ["(1) Informasi rahasia dalam perjanjian ini adalah:", ...read.list("kinds"), "(2) Informasi rahasia tidak mencakup hal yang sudah diketahui umum, sudah dimiliki penerima secara sah sebelumnya, atau dikembangkan sendiri tanpa memakai informasi itu."] },
      { title: "Kewajiban menjaga", paragraphs: [`(1) ${taker} memakai informasi rahasia hanya untuk tujuan dalam Pasal 1 dan menjaganya seperti menjaga informasinya sendiri.`, "(2) Informasi rahasia hanya dibagikan kepada orang yang perlu mengetahuinya dan yang terikat kewajiban yang sama.", `(3) Jika hukum mewajibkan informasi dibuka, ${both ? "pihak itu" : "Pihak Kedua"} memberitahukannya lebih dahulu kepada pihak lainnya sejauh diizinkan.`] },
      { title: "Hak atas informasi", paragraphs: [`Informasi rahasia tetap milik pihak yang memberikannya. Perjanjian ini tidak mengalihkan hak cipta, merek, atau hak lainnya, dan tidak membatasi ${both ? "para pihak" : "Pihak Kedua"} untuk bekerja di bidang yang sama tanpa memakai informasi itu.`] },
      { title: "Masa berlaku", paragraphs: [`(1) Kewajiban dalam perjanjian ini berlaku selama ${read.days("months", "bulan")} sejak ditandatangani.`, `(2) Atas permintaan tertulis, informasi rahasia dan salinannya dikembalikan atau dihapus paling lambat ${read.days("back")}.`] },
      { title: "Pelanggaran", paragraphs: [`${giver} dapat meminta pelanggaran dihentikan dan menuntut penggantian kerugian langsung yang dapat dibuktikan.`] },
      change,
      dispute(read),
    ];
  },
};

export const TEMPLATES: readonly Template[] = [freelance, rent, loan, sale, nda];
export const templateOf = (id: string | undefined): Template => TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0]!;

const PARTY = (side: "first" | "second", example: [string, string, string]): Field[] => [
  { id: `${side}Name`, type: "text", label: "Nama lengkap atau nama usaha", example: example[0], wide: true },
  { id: `${side}Id`, type: "text", label: "NIK atau NIB", hint: "Boleh diisi dengan tangan nanti", example: example[1] },
  { id: `${side}Signer`, type: "text", label: "Diwakili oleh", hint: "Hanya untuk usaha", example: "" },
  { id: `${side}Position`, type: "text", label: "Jabatan wakil", example: "" },
  { id: `${side}Address`, type: "text", label: "Alamat", example: example[2], wide: true },
];
export const partySections = ({ roles }: Template): readonly Section[] => [
  { title: `Pihak Pertama: ${roles[0]}`, fields: PARTY("first", ["Maya Contohsari", "0000000000000001", "Jalan Teladan Nomor 1, Kota Bandung"]) },
  { title: `Pihak Kedua: ${roles[1]}`, fields: PARTY("second", ["Bagas Contohwan", "0000000000000002", "Jalan Contoh Nomor 2, Kota Surabaya"]) },
];
export const SIGNING: Section = {
  title: "Tanda tangan",
  fields: [
    { id: "place", type: "text", label: "Kota penandatanganan", example: "Yogyakarta" },
    { id: "date", type: "date", label: "Tanggal", example: "2027-01-04" },
    { id: "court", type: "text", label: "Kota pengadilan pilihan", hint: "Dipakai kalau musyawarah gagal", example: "Yogyakarta" },
    { id: "number", type: "text", label: "Nomor surat", hint: "Boleh kosong", example: "001/I/2027" },
    { id: "stamp", type: "choice", label: "Kotak e-Meterai", options: [["SECOND", "Di tanda tangan Pihak Kedua"], ["FIRST", "Di tanda tangan Pihak Pertama"], ["BOTH", "Di kedua tanda tangan"], ["NONE", "Tanpa kotak"]], start: "SECOND", example: "SECOND", wide: true },
    { id: "witness1", type: "text", label: "Saksi 1", hint: "Boleh kosong", example: "" },
    { id: "witness2", type: "text", label: "Saksi 2", hint: "Boleh kosong", example: "" },
  ],
};
export const sectionsOf = (template: Template): readonly Section[] => [...partySections(template), ...template.sections, SIGNING];

const collect = (template: Template, pick: (field: Field) => string): Values => Object.fromEntries(sectionsOf(template).flatMap((section) => section.fields).map((field) => [field.id, pick(field)]));
export const startValues = (template: Template): Values => collect(template, (field) => field.start ?? "");
export const exampleValues = (template: Template): Values => collect(template, (field) => field.example);

function party(values: Values, side: "first" | "second", role: string): Party {
  const read = (name: string) => (values[`${side}${name}`] ?? "").replace(/\s+/g, " ").trim();
  return { role, name: read("Name"), idNumber: read("Id"), address: read("Address"), signer: read("Signer"), position: read("Position") };
}
function introduce({ role, name, idNumber, address, signer, position }: Party, index: number): string {
  const side = index === 1 ? "PIHAK PERTAMA" : "PIHAK KEDUA";
  return `${index}. ${orGap(name, `nama ${role.toLowerCase()}`)}, ${signer ? "NIB" : "NIK"} ${orGap(idNumber, `${signer ? "NIB" : "NIK"} ${role.toLowerCase()}`)}, beralamat di ${orGap(address, `alamat ${role.toLowerCase()}`)}${signer ? `, dalam hal ini diwakili oleh ${signer}${position ? ` selaku ${position}` : ""}` : ""}, bertindak sebagai ${role}, selanjutnya disebut ${side}.`;
}

export function draw(template: Template, values: Values): Agreement {
  const read = readerFor({ ...template, sections: sectionsOf(template) }, values);
  const first = party(values, "first", template.roles[0]);
  const second = party(values, "second", template.roles[1]);
  const date = read.raw("date");
  const stamp = read.raw("stamp");
  return {
    title: template.title,
    number: read.raw("number"),
    opening: [`Pada hari ${weekday(date) ?? gap("hari")}, tanggal ${read.date("date")}, di ${read.text("place")}, yang bertanda tangan di bawah ini:`, introduce(first, 1), introduce(second, 2), "Kedua belah pihak sepakat mengadakan perjanjian dengan ketentuan sebagai berikut:"],
    clauses: template.clauses(read),
    closing: "Demikian perjanjian ini dibuat dalam rangkap 2 (dua) yang mempunyai kekuatan hukum yang sama, masing-masing satu untuk setiap pihak, dan ditandatangani dalam keadaan sadar tanpa paksaan.",
    place: read.text("place"),
    date: read.date("date"),
    first,
    second,
    witnesses: [read.raw("witness1"), read.raw("witness2")].filter(Boolean),
    stamp: stamp === "FIRST" || stamp === "BOTH" || stamp === "NONE" ? stamp : "SECOND",
  };
}
