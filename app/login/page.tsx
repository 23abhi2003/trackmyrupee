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
    // On success, AppShellInner's route guard redirects to "/" automatically.
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF7EF] px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand Header matching Anjaneya Decorations */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-36 h-28 sm:w-44 sm:h-32 rounded-2xl p-2 bg-white border-2 border-[#EB9323]/55 shadow-sm flex items-center justify-center mb-4">
            <Image
              src="/logo.png"
              alt="Track My Rupee logo"
              width={176}
              height={120}
              priority
              className="w-full h-full object-contain rounded-xl"
            />
          </div>

          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: "var(--font-display)" }}
          >
            <span className="text-[#EB9323]">Track</span>{" "}
            <span className="text-[#061B68]">My Rupee</span>
          </h1>

          <p
            className="text-xs uppercase tracking-[0.22em] text-[#061B68]/70 mt-1.5 font-semibold"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Income &bull; Tracking &bull; Growth
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-md border border-[#EB9323]/35 p-7 sm:p-9">
          <div className="text-center mb-8">
            <h2
              className="text-2xl font-bold text-[#061B68] tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Sign In
            </h2>
            <p className="text-sm text-[#061B68]/65 mt-1.5 max-w-xs mx-auto">
              Enter your registered mobile number &amp; PIN to unlock your encrypted vault
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div className="pt-2">
              <Input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                label="Mobile number"
                labelPlacement="outside"
                placeholder="Enter 10-digit mobile number"
                variant="bordered"
                size="lg"
                value={phone}
                onValueChange={setPhone}
                isRequired
                radius="sm"
                classNames={{
                  label: "!text-[#061B68] font-semibold",
                }}
                startContent={<Phone className="w-4 h-4 text-[#0A2484] shrink-0" />}
              />
            </div>

            <div className="pt-2">
              <Input
                type={showPin ? "text" : "password"}
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                label="PIN"
                labelPlacement="outside"
                placeholder="Enter your 4-digit PIN"
                variant="bordered"
                size="lg"
                value={pin}
                onValueChange={(v) => setPin(v.replace(/\D/g, "").slice(0, 4))}
                isRequired
                radius="sm"
                classNames={{
                  label: "!text-[#061B68] font-semibold",
                  input: "font-mono tracking-[0.3em] placeholder:tracking-normal",
                }}
                startContent={<Lock className="w-4 h-4 text-[#0A2484] shrink-0" />}
                endContent={
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    aria-label={showPin ? "Hide PIN" : "Show PIN"}
                    className="text-[#061B68]/40 hover:text-[#061B68] p-1 transition-colors"
                    tabIndex={-1}
                  >
                    {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                }
              />
            </div>

            {error && (
              <p className="text-sm text-[#C82333] bg-[#C82333]/5 border border-[#C82333]/25 rounded-md px-3.5 py-2.5">
                {error}
              </p>
            )}

            <div className="pt-1">
              <Button
                type="submit"
                color="primary"
                size="lg"
                radius="sm"
                className="w-full font-bold text-[#061B68] text-base shadow-sm"
                isLoading={submitting}
              >
                Sign In
              </Button>
            </div>
          </form>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#16803C] bg-[#16803C]/8 border border-[#16803C]/20 rounded-lg px-3 py-2 font-mono">
            <ShieldCheck size={15} className="shrink-0" />
            <span>AES-256 Encrypted Per-Person Vault</span>
          </div>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px flex-1 bg-[#061B68]/10" />
            <span
              className="text-xs text-[#061B68]/40 uppercase tracking-wider"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              OR
            </span>
            <div className="h-px flex-1 bg-[#061B68]/10" />
          </div>

          <p className="text-center text-sm text-[#061B68]/65">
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
