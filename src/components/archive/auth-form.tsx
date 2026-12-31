"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { control, Labelled, Switcher } from "@/components/ui/field";
import { cloud, googleEnabled, RESET_KEY } from "@/lib/cloud/client";
import { useAccount } from "@/stores/account";

type Mode = "IN" | "NEW" | "RESET";
const ACTION: Record<Mode, string> = { IN: "Masuk", NEW: "Buat akun", RESET: "Kirim tautan" };
const small = "min-h-9 text-note font-semibold text-muted underline underline-offset-4 hover:text-ink";
const heading = "font-serif text-2xl font-semibold tracking-[-0.02em]";

/** Says what to do next. The messages of the account server are written for developers. */
export function explain(problem: unknown): string {
  const text = (problem instanceof Error ? problem.message : "").toLowerCase();
  if (text.includes("invalid login")) return "Email dan kata sandinya tidak cocok. Periksa keduanya, atau atur ulang kata sandi.";
  if (text.includes("not confirmed")) return "Konfirmasi dulu emailnya. Tautannya ada di pesan yang kami kirim.";
  if (text.includes("already registered")) return "Email ini sudah punya akun. Pilih Masuk.";
  if (text.includes("rate limit") || text.includes("security purposes")) return "Terlalu sering dicoba. Tunggu satu menit, lalu coba lagi.";
  if (text.includes("password")) return "Pilih kata sandi yang lebih kuat: paling sedikit 8 huruf, dengan angka.";
  if (text.includes("fetch") || text.includes("network")) return "Server akun tidak bisa dihubungi. Periksa koneksi internet, lalu coba lagi.";
  return "Belum berhasil. Coba lagi sebentar lagi.";
}

function Password({ fresh }: { fresh: boolean }) {
  return <Labelled label={fresh ? "Kata sandi baru" : "Kata sandi"} hint={fresh ? "Paling sedikit 8 huruf." : undefined}>{(ids) => <input {...ids} name="password" type="password" autoComplete={fresh ? "new-password" : "current-password"} minLength={fresh ? 8 : undefined} required className={control} />}</Labelled>;
}

export function AuthForm() {
  const [mode, setMode] = useState<Mode>("IN");
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [google, setGoogle] = useState(false);
  const refresh = useAccount((state) => state.refresh);
  useEffect(() => {
    let here = true;
    void googleEnabled().then((enabled) => here && setGoogle(enabled));
    return () => {
      here = false;
    };
  }, []);
  function change(next: Mode) {
    setMode(next);
    setTrouble(null);
    setSent(null);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setTrouble(null);
    try {
      const { auth } = await cloud();
      const callback = `${location.origin}/auth/callback`;
      if (mode === "IN") {
        const { error } = await auth.signInWithPassword({ email, password });
        if (error) throw error;
        await refresh();
      } else if (mode === "NEW") {
        const { data, error } = await auth.signUp({ email, password, options: { emailRedirectTo: callback } });
        if (error) throw error;
        if (data.session) await refresh();
        else setSent(`Buka tautan yang kami kirim ke ${email}. Setelah itu, masuk di sini.`);
      } else {
        const { error } = await auth.resetPasswordForEmail(email, { redirectTo: callback });
        if (error) throw error;
        // Remembered here and not in the address, which has to be exactly the one that the account server allows.
        try {
          localStorage.setItem(RESET_KEY, String(Date.now()));
        } catch {
          // Without storage, the link signs in and the password can be changed later.
        }
        setSent(`Kalau ${email} punya akun, tautannya sedang dikirim. Buka di perangkat ini.`);
      }
    } catch (problem) {
      setTrouble(explain(problem));
    } finally {
      setBusy(false);
    }
  }
  async function withGoogle() {
    setTrouble(null);
    try {
      const { error } = await (await cloud()).auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/callback` } });
      if (error) throw error;
    } catch (problem) {
      setTrouble(explain(problem));
    }
  }

  if (sent) return <div role="status" className="space-y-3"><h2 className={heading}>Periksa email Anda</h2><p className="text-body text-muted">{sent}</p><Button onClick={() => change("IN")}>Kembali ke halaman masuk</Button></div>;
  return (
    <div className="space-y-5">
      {mode === "RESET" ? <h2 className={heading}>Atur ulang kata sandi</h2> : <Switcher label="Akun Deceng" value={mode} onValue={change} options={[["IN", "Masuk"], ["NEW", "Buat akun"]]} />}
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <Labelled label="Email">{(ids) => <input {...ids} name="email" type="email" autoComplete="email" required className={control} />}</Labelled>
        {mode === "RESET" ? null : <Password key={mode} fresh={mode === "NEW"} />}
        {trouble ? <p role="alert" className="text-note font-medium text-high-ink">{trouble}</p> : null}
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>{busy ? "Sebentar" : ACTION[mode]}</Button>
      </form>
      {google && mode !== "RESET" ? <Button size="lg" className="w-full" onClick={() => void withGoogle()}>Lanjutkan dengan Google</Button> : null}
      <button type="button" onClick={() => change(mode === "RESET" ? "IN" : "RESET")} className={small}>{mode === "RESET" ? "Kembali ke halaman masuk" : "Lupa kata sandi?"}</button>
    </div>
  );
}

export function NewPassword({ onDone }: { onDone: () => void }) {
  const [trouble, setTrouble] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    setBusy(true);
    try {
      const { error } = await (await cloud()).auth.updateUser({ password });
      if (error) throw error;
      onDone();
    } catch (problem) {
      setTrouble(explain(problem));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4">
      <h2 className={heading}>Pilih kata sandi baru</h2>
      <Password fresh />
      {trouble ? <p role="alert" className="text-note font-medium text-high-ink">{trouble}</p> : null}
      <Button type="submit" variant="primary" size="lg" disabled={busy}>Simpan kata sandi</Button>
    </form>
  );
}
