"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Input, Button } from "@heroui/react";
import { Eye, EyeOff, Phone, Lock, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/Auth";

export default function LoginPage() {
  const { login } = useAuth();

  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError("");

    if (!phone.trim() || !pin.trim()) {
      setError("Enter your mobile number and 4-digit PIN.");
      return;
    }

    setSubmitting(true);
    const result = await login(phone.trim(), pin.trim());
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error || "Sign in failed. Please try again.");
    }
  }

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-[#FAF7EF] px-4 py-5 sm:px-6 sm:py-10">
      <div className="w-full max-w-[380px] sm:max-w-[420px]">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-4 sm:mb-6">
          <div className="w-28 h-[74px] sm:w-36 sm:h-24 rounded-xl sm:rounded-2xl p-1 bg-white border-2 border-[#EB9323]/55 shadow-sm flex items-center justify-center mb-2.5 sm:mb-3 overflow-hidden">
            <Image
              src="/logo.png"
              alt="Track My Rupee logo"
              width={160}
              height={96}
              priority
              className="w-full h-full object-cover rounded-lg"
            />
          </div>

          <h1
            className="text-xl sm:text-3xl font-bold leading-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            <span className="text-[#EB9323]">Track</span>{" "}
            <span className="text-[#061B68]">My Rupee</span>
          </h1>

          <p
            className="text-[10px] sm:text-xs uppercase tracking-[0.2em] text-[#061B68]/70 mt-1 font-semibold"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Income &bull; Tracking &bull; Growth
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-md border border-[#EB9323]/35 p-5 sm:p-7">
          <div className="text-center mb-5 sm:mb-6">
            <h2
              className="text-xl sm:text-2xl font-bold text-[#061B68] tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Sign In
            </h2>
            <p className="text-xs sm:text-sm text-[#061B68]/65 mt-1 max-w-[260px] sm:max-w-xs mx-auto">
              Enter mobile number &amp; PIN to unlock your encrypted vault
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5" noValidate>
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              label="Mobile number"
              labelPlacement="outside"
              placeholder="10-digit mobile number"
              variant="bordered"
              size="md"
              value={phone}
              onValueChange={setPhone}
              isRequired
              radius="sm"
              classNames={{
                label: "!text-[#061B68] font-semibold text-xs sm:text-sm",
                input: "text-base sm:text-sm",
                inputWrapper: "h-11 sm:h-12",
              }}
              startContent={<Phone className="w-4 h-4 text-[#0A2484] shrink-0" />}
            />

            <Input
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              label="PIN"
              labelPlacement="outside"
              placeholder="4-digit PIN"
              variant="bordered"
              size="md"
              value={pin}
              onValueChange={(v) => setPin(v.replace(/\D/g, "").slice(0, 4))}
              isRequired
              radius="sm"
              classNames={{
                label: "!text-[#061B68] font-semibold text-xs sm:text-sm",
                input: "font-mono text-base sm:text-sm tracking-[0.28em] placeholder:tracking-normal",
                inputWrapper: "h-11 sm:h-12",
              }}
              startContent={<Lock className="w-4 h-4 text-[#0A2484] shrink-0" />}
              endContent={
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  aria-label={showPin ? "Hide PIN" : "Show PIN"}
                  className="text-[#061B68]/45 hover:text-[#061B68] p-1 transition-colors"
                  tabIndex={-1}
                >
                  {showPin ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              }
            />

            {error && (
              <p className="text-xs sm:text-sm text-[#C82333] bg-[#C82333]/5 border border-[#C82333]/25 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <Button
              type="submit"
              color="primary"
              size="md"
              radius="sm"
              className="w-full h-11 sm:h-12 font-bold text-[#061B68] text-sm sm:text-base shadow-sm"
              isLoading={submitting}
            >
              Sign In
            </Button>
          </form>

          <div className="mt-4 sm:mt-5 flex items-center justify-center gap-1.5 text-[11px] sm:text-xs text-[#16803C] bg-[#16803C]/8 border border-[#16803C]/20 rounded-lg px-2.5 py-1.5 font-mono">
            <ShieldCheck size={14} className="shrink-0" />
            <span>AES-256 Encrypted Per-Person Vault</span>
          </div>

          <div className="flex items-center gap-3 my-4 sm:my-5">
            <div className="h-px flex-1 bg-[#061B68]/10" />
            <span
              className="text-[11px] text-[#061B68]/40 uppercase tracking-wider"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              OR
            </span>
            <div className="h-px flex-1 bg-[#061B68]/10" />
          </div>

          <p className="text-center text-xs sm:text-sm text-[#061B68]/65">
            Need help signing in?{" "}
            <a
              href="tel:9704452180"
              className="text-[#C96F12] font-semibold hover:underline"
            >
              Call 9704452180
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
