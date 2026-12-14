"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Input, Button, Chip } from "@heroui/react";
import { Eye, EyeOff, Phone, Lock, User, KeyRound, CheckCircle2, Mail } from "lucide-react";
import { useAuth } from "@/lib/Auth";

type Mode = "login" | "register";

export default function LoginPage() {
  const { login, sendOtp, verifyOtp, register } = useAuth();

  const [mode, setMode] = useState<Mode>("login");

  // ---- Sign In state ----
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // ---- Create Account state ----
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [demoOtpBanner, setDemoOtpBanner] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [showRegPass, setShowRegPass] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  function switchMode(next: Mode): void {
    setMode(next);
    setError("");
    setInfo("");
  }

  async function handleLoginSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError("");
    if (!identifier.trim() || !password.trim()) {
      setError("Enter your email or mobile number and password.");
      return;
    }
    setSubmitting(true);
    const result = await login(identifier.trim(), password.trim());
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || "Sign in failed. Please try again.");
    }
  }

  async function handleSendOtp(): Promise<void> {
    setError("");
    setInfo("");
    setDemoOtpBanner("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError("Enter a valid email address first.");
      return;
    }
    setSendingOtp(true);
    const res = await sendOtp(regEmail, regName);
    setSendingOtp(false);
    if (!res.ok || !res.otpToken) {
      setError(res.error || "Could not send email OTP.");
      return;
    }
    setOtpToken(res.otpToken);
    setOtpSent(true);
    setOtpVerified(false);
    if (res.emailSent) {
      setInfo("Verification OTP sent to your email.");
    } else if (res.demoOtp) {
      setDemoOtpBanner(`Test OTP (Email sender key not configured yet): ${res.demoOtp}`);
    }
  }

  async function handleVerifyOtp(): Promise<void> {
    setError("");
    if (!otpToken) {
      setError("Send email OTP first.");
      return;
    }
    if (otp.trim().length < 4) {
      setError("Enter the 6-digit OTP.");
      return;
    }
    setVerifyingOtp(true);
    const res = await verifyOtp(regEmail, otp, otpToken);
    setVerifyingOtp(false);
    if (!res.ok) {
      setError(res.error || "Invalid OTP.");
      return;
    }
    setOtpVerified(true);
    setInfo("Email verified successfully.");
  }

  async function handleRegisterSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError("");
    if (!regName.trim()) {
      setError("Enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (!otpSent || !otpToken) {
      setError("Please click Send OTP and verify your email.");
      return;
    }
    if (!otpVerified) {
      setError("Please verify your email OTP first.");
      return;
    }
    if (regPhone.replace(/\D/g, "").length < 10) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (regPassword.trim().length < 4) {
      setError("Create a password of at least 4 characters.");
      return;
    }
    if (regPassword !== regConfirm) {
      setError("Password and Confirm Password do not match.");
      return;
    }

    setSubmitting(true);
    const res = await register({
      name: regName.trim(),
      email: regEmail.trim(),
      phone: regPhone.trim(),
      password: regPassword.trim(),
      otp: otp.trim(),
      otpToken,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Could not create account.");
    }
  }

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-[#FAF7EF] px-4 py-5 sm:px-6 sm:py-8">
      <div className="w-full max-w-[390px] sm:max-w-[430px]">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-4 sm:mb-5">
          <div className="w-28 h-[74px] sm:w-36 sm:h-24 rounded-xl sm:rounded-2xl p-1 bg-white border-2 border-[#EB9323]/55 shadow-sm flex items-center justify-center mb-2 sm:mb-3 overflow-hidden">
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

        {/* Auth Card */}
        <div className="bg-white rounded-2xl shadow-md border border-[#EB9323]/35 p-5 sm:p-7">
          <div className="grid grid-cols-2 gap-1.5 bg-[#FAF7EF] p-1 rounded-lg border border-[#EB9323]/30 mb-5">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`py-2 rounded-md text-xs sm:text-sm font-bold transition-all ${
                mode === "login"
                  ? "bg-[#061B68] text-[#FAF7EF] shadow-xs"
                  : "text-[#061B68]/70 hover:text-[#061B68]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`py-2 rounded-md text-xs sm:text-sm font-bold transition-all ${
                mode === "register"
                  ? "bg-[#EB9323] text-[#061B68] shadow-xs"
                  : "text-[#061B68]/70 hover:text-[#061B68]"
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="text-center mb-5">
            <h2
              className="text-xl sm:text-2xl font-bold text-[#061B68] tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {mode === "login" ? "Sign In" : "Create Account"}
            </h2>
            <p className="text-xs sm:text-sm text-[#061B68]/65 mt-1">
              {mode === "login"
                ? "Enter your email or mobile number & password"
                : "Verify your email with OTP & create password"}
            </p>
          </div>

          {mode === "login" ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
              <Input
                type="text"
                autoComplete="username"
                label="Email or Mobile number"
                labelPlacement="outside"
                placeholder="Email or 10-digit mobile"
                variant="bordered"
                size="md"
                value={identifier}
                onValueChange={setIdentifier}
                isRequired
                radius="sm"
                classNames={{
                  label: "!text-[#061B68] font-semibold text-xs sm:text-sm",
                  input: "text-base sm:text-sm",
                  inputWrapper: "h-11 sm:h-12",
                }}
                startContent={<Mail className="w-4 h-4 text-[#0A2484] shrink-0" />}
              />

              <Input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                label="Password"
                labelPlacement="outside"
                placeholder="Enter password"
                variant="bordered"
                size="md"
                value={password}
                onValueChange={setPassword}
                isRequired
                radius="sm"
                classNames={{
                  label: "!text-[#061B68] font-semibold text-xs sm:text-sm",
                  input: "text-base sm:text-sm",
                  inputWrapper: "h-11 sm:h-12",
                }}
                startContent={<Lock className="w-4 h-4 text-[#0A2484] shrink-0" />}
                endContent={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="text-[#061B68]/45 hover:text-[#061B68] p-1 transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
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
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5" noValidate>
              <Input
                type="text"
                autoComplete="name"
                label="Full Name"
                labelPlacement="outside"
                placeholder="Enter your name"
                variant="bordered"
                size="md"
                value={regName}
                onValueChange={setRegName}
                isRequired
                radius="sm"
                classNames={{
                  label: "!text-[#061B68] font-semibold text-xs sm:text-sm",
                  input: "text-base sm:text-sm",
                  inputWrapper: "h-11",
                }}
                startContent={<User className="w-4 h-4 text-[#0A2484] shrink-0" />}
              />

              <div className="flex items-end gap-2">
                <Input
                  type="email"
                  autoComplete="email"
                  label="Email Address"
                  labelPlacement="outside"
                  placeholder="you@example.com"
                  variant="bordered"
                  size="md"
                  value={regEmail}
                  onValueChange={(v) => {
                    setRegEmail(v);
                    setOtpSent(false);
                    setOtpVerified(false);
                    setOtpToken("");
                  }}
                  isRequired
                  radius="sm"
                  classNames={{
                    label: "!text-[#061B68] font-semibold text-xs sm:text-sm",
                    input: "text-base sm:text-sm",
                    inputWrapper: "h-11",
                  }}
                  startContent={<Mail className="w-4 h-4 text-[#0A2484] shrink-0" />}
                />
                <Button
                  type="button"
                  color="secondary"
                  radius="sm"
                  className="h-11 px-3.5 font-semibold shrink-0"
                  isLoading={sendingOtp}
                  onPress={handleSendOtp}
                >
                  {otpSent ? "Resend" : "Send OTP"}
                </Button>
              </div>

              {demoOtpBanner && (
                <p className="text-xs font-mono text-[#061B68] bg-[#EB9323]/15 border border-[#EB9323]/40 rounded-md px-3 py-2">
                  {demoOtpBanner}
                </p>
              )}

              {otpSent && (
                <div className="flex items-end gap-2">
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    label="Email OTP"
                    labelPlacement="outside"
                    placeholder="6-digit OTP"
                    variant="bordered"
                    size="md"
                    isDisabled={otpVerified}
                    value={otp}
                    onValueChange={(v) => setOtp(v.replace(/\D/g, "").slice(0, 6))}
                    radius="sm"
                    classNames={{
                      label: "!text-[#061B68] font-semibold text-xs sm:text-sm",
                      input: "font-mono text-base sm:text-sm tracking-[0.25em]",
                      inputWrapper: "h-11",
                    }}
                    startContent={<KeyRound className="w-4 h-4 text-[#0A2484] shrink-0" />}
                  />
                  {otpVerified ? (
                    <Chip
                      color="success"
                      variant="flat"
                      className="h-11 px-3 font-semibold"
                      startContent={<CheckCircle2 size={15} />}
                    >
                      Verified
                    </Chip>
                  ) : (
                    <Button
                      type="button"
                      color="primary"
                      radius="sm"
                      className="h-11 px-4 font-bold text-[#061B68] shrink-0"
                      isLoading={verifyingOtp}
                      onPress={handleVerifyOtp}
                    >
                      Verify OTP
                    </Button>
                  )}
                </div>
              )}

              <Input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                label="Mobile Number"
                labelPlacement="outside"
                placeholder="10-digit mobile number"
                variant="bordered"
                size="md"
                value={regPhone}
                onValueChange={setRegPhone}
                isRequired
                radius="sm"
                classNames={{
                  label: "!text-[#061B68] font-semibold text-xs sm:text-sm",
                  input: "text-base sm:text-sm",
                  inputWrapper: "h-11",
                }}
                startContent={<Phone className="w-4 h-4 text-[#0A2484] shrink-0" />}
              />

              <Input
                type={showRegPass ? "text" : "password"}
                autoComplete="new-password"
                label="Create Password"
                labelPlacement="outside"
                placeholder="At least 4 characters"
                variant="bordered"
                size="md"
                value={regPassword}
                onValueChange={setRegPassword}
                isRequired
                radius="sm"
                classNames={{
                  label: "!text-[#061B68] font-semibold text-xs sm:text-sm",
                  input: "text-base sm:text-sm",
                  inputWrapper: "h-11",
                }}
                startContent={<Lock className="w-4 h-4 text-[#0A2484] shrink-0" />}
                endContent={
                  <button
                    type="button"
                    onClick={() => setShowRegPass((v) => !v)}
                    aria-label={showRegPass ? "Hide password" : "Show password"}
                    className="text-[#061B68]/45 hover:text-[#061B68] p-1"
                    tabIndex={-1}
                  >
                    {showRegPass ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                }
              />

              <Input
                type={showRegPass ? "text" : "password"}
                autoComplete="new-password"
                label="Confirm Password"
                labelPlacement="outside"
                placeholder="Re-enter password"
                variant="bordered"
                size="md"
                value={regConfirm}
                onValueChange={setRegConfirm}
                isRequired
                radius="sm"
                classNames={{
                  label: "!text-[#061B68] font-semibold text-xs sm:text-sm",
                  input: "text-base sm:text-sm",
                  inputWrapper: "h-11",
                }}
                startContent={<Lock className="w-4 h-4 text-[#0A2484] shrink-0" />}
              />

              {info && (
                <p className="text-xs text-[#16803C] bg-[#16803C]/8 border border-[#16803C]/25 rounded-md px-3 py-2">
                  {info}
                </p>
              )}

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
                className="w-full h-11 font-bold text-[#061B68] text-sm sm:text-base shadow-sm"
                isLoading={submitting}
              >
                Create Account
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
