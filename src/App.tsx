import React, { useState } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import { CustomerPortal } from "./components/CustomerPortal";
import { DeliveryPartnerPortal } from "./components/DeliveryPartnerPortal";
import { AdminPortal } from "./components/AdminPortal";
import { UserPersona } from "./types";
import { Bike, ShieldCheck, UtensilsCrossed, ArrowRight, Flame } from "lucide-react";

// ─── Role Selection Landing Page ────────────────────────────────────────────

type RoleChoice = "customer" | "delivery" | "admin" | null;

function LandingPage({ onSelect }: { onSelect: (role: RoleChoice) => void }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 flex flex-col items-center justify-center px-4 py-12">
      {/* Brand */}
      <div className="text-center mb-12 space-y-3">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-14 h-14 bg-gradient-to-tr from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Flame className="w-8 h-8 text-white" />
          </div>
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight">
          Flavour <span className="text-amber-400">Folds</span>
        </h1>
        <p className="text-slate-400 text-sm md:text-base max-w-sm mx-auto leading-relaxed">
          Artisan food delivered to your door. Please choose how you'd like to continue.
        </p>
      </div>

      {/* Role Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 w-full max-w-3xl">
        {/* Customer */}
        <button
          onClick={() => onSelect("customer")}
          className="group relative bg-white/5 hover:bg-amber-500/10 border border-white/10 hover:border-amber-500/40 rounded-3xl p-8 text-left transition-all duration-200 hover:shadow-lg hover:shadow-amber-500/10 cursor-pointer"
        >
          <div className="w-12 h-12 bg-amber-500/20 rounded-2xl flex items-center justify-center mb-5 group-hover:bg-amber-500/30 transition">
            <UtensilsCrossed className="w-6 h-6 text-amber-400" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">I'm a Customer</h3>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            Browse the menu, place orders, and track deliveries in real time.
          </p>
          <div className="flex items-center gap-2 text-amber-400 text-sm font-semibold">
            <span>Sign in / Sign up</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        {/* Delivery Partner */}
        <button
          onClick={() => onSelect("delivery")}
          className="group relative bg-white/5 hover:bg-orange-500/10 border border-white/10 hover:border-orange-500/40 rounded-3xl p-8 text-left transition-all duration-200 hover:shadow-lg hover:shadow-orange-500/10 cursor-pointer"
        >
          <div className="w-12 h-12 bg-orange-500/20 rounded-2xl flex items-center justify-center mb-5 group-hover:bg-orange-500/30 transition">
            <Bike className="w-6 h-6 text-orange-400" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">I'm a Delivery Partner</h3>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            Accept delivery jobs, pick up from the kitchen, and earn money.
          </p>
          <div className="flex items-center gap-2 text-orange-400 text-sm font-semibold">
            <span>Sign in / Join us</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        {/* Admin */}
        <button
          onClick={() => onSelect("admin")}
          className="group relative bg-white/5 hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/40 rounded-3xl p-8 text-left transition-all duration-200 hover:shadow-lg hover:shadow-rose-500/10 cursor-pointer"
        >
          <div className="w-12 h-12 bg-rose-500/20 rounded-2xl flex items-center justify-center mb-5 group-hover:bg-rose-500/30 transition">
            <ShieldCheck className="w-6 h-6 text-rose-400" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Admin / Kitchen</h3>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            Manage orders, menu, delivery partners, offers, and all operations.
          </p>
          <div className="flex items-center gap-2 text-rose-400 text-sm font-semibold">
            <span>Sign in only</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>
      </div>

      <p className="mt-10 text-xs text-slate-600">
        © 2026 Flavour Folds Inc. All rights reserved.
      </p>
    </div>
  );
}

// ─── App Shell with top nav ──────────────────────────────────────────────────

function AppShell({ role, onBack }: { role: RoleChoice; onBack: () => void }) {
  const { setCurrentPersona, customerUser, driverUser, isAdminAuthenticated } = useApp();

  // Sync persona to context so components that rely on it still work
  React.useEffect(() => {
    if (role === "customer") setCurrentPersona(UserPersona.CUSTOMER);
    else if (role === "delivery") setCurrentPersona(UserPersona.DELIVERY_PARTNER);
    else if (role === "admin") setCurrentPersona(UserPersona.ADMIN);
  }, [role]);

  const roleLabel =
    role === "customer"
      ? "Customer App"
      : role === "delivery"
      ? "Delivery Partner Hub"
      : "Admin & Kitchen Portal";

  const roleColor =
    role === "customer"
      ? "text-amber-500"
      : role === "delivery"
      ? "text-orange-500"
      : "text-rose-500";

  const RoleIcon =
    role === "customer"
      ? UtensilsCrossed
      : role === "delivery"
      ? Bike
      : ShieldCheck;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top navigation bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-100 shadow-sm px-4 md:px-8 py-3 flex items-center justify-between gap-4">
        {/* Brand + current role */}
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-2 hover:opacity-75 transition"
            title="Back to role selection"
          >
            <div className="w-9 h-9 bg-gradient-to-tr from-amber-500 to-orange-500 rounded-xl flex items-center justify-center shadow-sm">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <span className="font-black text-slate-900 text-base tracking-tight hidden sm:block">
              Flavour Folds
            </span>
          </button>

          <div className="h-5 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-1.5">
            <RoleIcon className={`w-4 h-4 ${roleColor}`} />
            <span className={`text-xs font-bold ${roleColor}`}>{roleLabel}</span>
          </div>
        </div>

        {/* Back / switch role button */}
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition"
        >
          <ArrowRight className="w-3.5 h-3.5 rotate-180" />
          <span>Switch Role</span>
        </button>
      </header>

      {/* Portal content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 py-6">
        {role === "customer" && <CustomerPortal />}
        {role === "delivery" && <DeliveryPartnerPortal />}
        {role === "admin" && <AdminPortal />}
      </main>

      <footer className="bg-white border-t border-slate-100 py-5 text-center text-xs text-slate-400">
        © 2026 Flavour Folds Inc. — Artisan food delivery, built with care.
      </footer>
    </div>
  );
}

// ─── Root ────────────────────────────────────────────────────────────────────

function FlavourFoldsApp() {
  const [selectedRole, setSelectedRole] = useState<RoleChoice>(null);

  if (!selectedRole) {
    return <LandingPage onSelect={setSelectedRole} />;
  }

  return <AppShell role={selectedRole} onBack={() => setSelectedRole(null)} />;
}

export default function App() {
  return (
    <AppProvider>
      <FlavourFoldsApp />
    </AppProvider>
  );
}
