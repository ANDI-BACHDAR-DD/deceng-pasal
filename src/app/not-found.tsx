import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-[60dvh] content-center justify-items-start gap-5">
      <h1 className="font-serif text-5xl font-medium tracking-[-0.03em]">Halaman ini tidak ada</h1>
      <p className="max-w-[40ch] text-body text-muted">Alamatnya mungkin salah ketik. Kontrak contoh dan pembaca PDF ada di halaman utama.</p>
      <Button asChild variant="primary" size="lg"><Link href="/">Buka halaman utama</Link></Button>
    </div>
  );
}
