import type { Basis, LawId } from "@/lib/contract/types";

export type Law = { short: string; full: string; url: string; /** The page of one article, where such a page exists. */ article?: (number: string) => string };

/** Every law that a note may name, with the place to read it. See docs/law.md for when they were read. */
export const LAWS: Record<LawId, Law> = {
  UU27: { short: "UU 27/2026", full: "Undang-Undang Nomor 27 Tahun 2026 tentang Pelindungan Ketenagakerjaan, berlaku sejak 28 Oktober 2026", url: "https://peraturan.bpk.go.id/Details/359755/uu-no-27-tahun-2026-pelindungan-ketenagakerjaan", article: (number) => `https://regulasikerja.com/teks/uu-27-2026/#pasal-${number}` },
  PP35: { short: "PP 35/2021", full: "Peraturan Pemerintah Nomor 35 Tahun 2021, tetap berlaku sepanjang tidak bertentangan dengan UU 27/2026", url: "https://peraturan.bpk.go.id/Details/161904/pp-no-35-tahun-2021" },
  UU39: { short: "UU 39/1999", full: "Undang-Undang Nomor 39 Tahun 1999 tentang Hak Asasi Manusia", url: "https://peraturan.bpk.go.id/Details/45361/uu-no-39-tahun-1999" },
  UU2: { short: "UU 2/2004", full: "Undang-Undang Nomor 2 Tahun 2004 tentang Penyelesaian Perselisihan Hubungan Industrial", url: "https://peraturan.bpk.go.id/Details/40452/uu-no-2-tahun-2004" },
  BW: { short: "KUHPerdata", full: "Kitab Undang-Undang Hukum Perdata, Buku Kedua tentang Barang dan Buku Ketiga tentang Perikatan", url: "https://id.wikisource.org/wiki/Kitab_Undang-Undang_Hukum_Perdata/Buku_Ketiga" },
  UU28: { short: "UU 28/2014", full: "Undang-Undang Nomor 28 Tahun 2014 tentang Hak Cipta", url: "https://peraturan.bpk.go.id/Details/38690/uu-no-28-tahun-2014" },
  UU8: { short: "UU 8/1999", full: "Undang-Undang Nomor 8 Tahun 1999 tentang Perlindungan Konsumen", url: "https://peraturan.bpk.go.id/Details/45288/uu-no-8-tahun-1999" },
};
export function linkOf({ law, article }: Basis): string {
  // The pledge stands in the second book of the Civil Code, everything else that is used here in the third.
  if (law === "BW" && article === "Pasal 1154") return "https://id.wikisource.org/wiki/Kitab_Undang-Undang_Hukum_Perdata/Buku_Kedua";
  const number = /\d+/.exec(article)?.[0];
  return (number && LAWS[law].article?.(number)) || LAWS[law].url;
}
