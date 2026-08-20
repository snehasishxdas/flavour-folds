/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { OrderStatus, Driver } from "../types";
import { 
  Bike, Wallet, Star, Shield, Clock, MapPin, CheckCircle2, 
  X, Compass, Bell, Play, Award, HelpCircle, UserCheck, KeyRound, AlertTriangle,
  User, Settings, ArrowRight, ShieldCheck, Mail, Phone, Lock
} from "lucide-react";
import { database, auth as fbAuth, googleProvider, signInWithPopup, signInWithEmailAndPassword } from "../firebase";
import { ref, get, update, set } from "firebase/database";

export const DeliveryPartnerPortal: React.FC = () => {
  const {
    orders,
    drivers,
    setOrders,
    updateOrderStatus,
    simulateDriverDrift,
    addAuditLog,
    courierRequestJob,
    courierReachedKitchen,
    courierRequestPickupOtp,
    courierVerifyPickupOtp,
    sendPremiumEmail,
    customerUser,
    driverUser,
    setDriverUser,
    driverLogout,
    registerDriver,
    googleSignInDriver,
    updateProfileDetails,
    deleteAccount,
    courierSubmitDeliveryOtp,
    checkEmailExists,
    sendAuthOtp,
    verifyAuthOtp,
    checkPasswordSignIn
  } = useApp();

  // Authentication States
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [typedEmail, setTypedEmail] = useState("");
  const [typedPassword, setTypedPassword] = useState("");
  const [typedName, setTypedName] = useState("");
  const [typedPhone, setTypedPhone] = useState("");
  const [typedDob, setTypedDob] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Progressive authentication state hooks
  const [emailChecked, setEmailChecked] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const [typedOtpCode, setTypedOtpCode] = useState("");
  const [signInMethod, setSignInMethod] = useState<"password" | "otp">("otp");

  // Google new-user profile completion
  const [googleNewUser, setGoogleNewUser] = useState<any>(null);
  const [googleProfileStep, setGoogleProfileStep] = useState(false);
  const [googlePhone, setGooglePhone] = useState("");
  const [googleDob, setGoogleDob] = useState("");

  // Portal Tabs
  const [activePortalTab, setActivePortalTab] = useState<"deliveries" | "profile">("deliveries");

  // Profile Edit States
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editDob, setEditDob] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");

  // Sync profile details
  useEffect(() => {
    if (driverUser) {
      setEditName(driverUser.name || "");
      setEditPhone(driverUser.phone || "");
      setEditDob(driverUser.dateOfBirth || "");
    }
  }, [driverUser]);

  // Active driver information mapped from database
  const activeDriverId = driverUser ? driverUser.uid : "";
  const currentDriver = drivers.find(d => d.id === activeDriverId) || {
    id: "",
    name: driverUser?.name || "Loading...",
    phone: driverUser?.phone || "",
    status: "OFFLINE",
    wallet: 0,
    earnings: 0,
    rating: 5.0,
    coords: { lat: 34.0522, lng: -118.2437 }
  };

  const [isOnline, setIsOnline] = useState(true);
  const [pickupOtpInput, setPickupOtpInput] = useState("");
  const [pickupOtpError, setPickupOtpError] = useState("");
  
  const [typedDoorstepOtp, setTypedDoorstepOtp] = useState("");
  const [doorstepOtpError, setDoorstepOtpError] = useState("");
  const [isDoorstepModalOpen, setIsDoorstepModalOpen] = useState(false);

  // Available orders accepted by the kitchen (CONFIRMED or PREPARING or READY) with no driver assigned
  const availableOrders = orders.filter(
    order => !order.driverId && !order.courierRequested && 
             (order.status === OrderStatus.CONFIRMED || order.status === OrderStatus.PREPARING || order.status === OrderStatus.READY)
  );

  // Active delivery contract under this driver
  const activeDelivery = orders.find(
    order => (order.driverId === activeDriverId || order.courierOfferingId === activeDriverId) && 
             order.status !== OrderStatus.DELIVERED && 
             order.status !== OrderStatus.CANCELLED
  );

  const handleToggleOnline = () => {
    setIsOnline(!isOnline);
    // Update driver status in Firebase Realtime Database
    update(ref(database, `drivers/${activeDriverId}`), {
      status: !isOnline ? "ONLINE" : "OFFLINE"
    });
    addAuditLog(`Courier ${currentDriver.name} is now ${!isOnline ? "ONLINE" : "OFFLINE"}.`, !isOnline ? "success" : "warning");
  };

  const handleApplyForJob = (orderId: string) => {
    if (!isOnline) {
      addAuditLog("You cannot accept deliveries while OFFLINE. Toggle online status.", "warning");
      return;
    }
    courierRequestJob(orderId, activeDriverId);
  };

  // ── Email Check existence ──────────────────────────────────────────────────
  const handleEmailCheck = async () => {
    setAuthError("");
    const email = typedEmail.trim().toLowerCase();
    if (!email) {
      setAuthError("Please enter a valid email address.");
      return;
    }
    setAuthLoading(true);
    try {
      const exists = await checkEmailExists(email, "driver");
      setEmailChecked(true);
      if (exists) {
        setAuthTab("signin");
        setSignInMethod("otp");
      } else {
        setAuthTab("signup");
      }
    } catch (err: any) {
      setAuthError(err.message || "Failed to verify email address.");
    }
    setAuthLoading(false);
  };

  // ── Email OTP request ───────────────────────────────────────────────────────
  const handleSendAuthOtp = async () => {
    setAuthError("");
    const email = typedEmail.trim().toLowerCase();
    setAuthLoading(true);
    try {
      await sendAuthOtp(email, "driver");
      setOtpRequested(true);
      setTypedOtpCode("");
    } catch (err: any) {
      setAuthError(err.message || "Failed to transmit OTP code.");
    }
    setAuthLoading(false);
  };

  // ── Verify OTP login ───────────────────────────────────────────────────────
  const handleVerifyAuthOtp = async () => {
    setAuthError("");
    const email = typedEmail.trim().toLowerCase();
    if (!typedOtpCode.trim()) {
      setAuthError("Please enter the 4-digit code sent to your email.");
      return;
    }
    setAuthLoading(true);
    try {
      const res = await verifyAuthOtp(email, typedOtpCode.trim(), "driver");
      if (res.success && res.user) {
        setDriverUser(res.user);
        setIsOnline(true);
        resetAuthModalStates();
      } else {
        setAuthError(res.message || "Invalid OTP code.");
      }
    } catch (err: any) {
      setAuthError(err.message || "Verification failed.");
    }
    setAuthLoading(false);
  };

  // ── Password-based sign in ─────────────────────────────────────────────────
  const handlePasswordSignIn = async () => {
    setAuthError("");
    const email = typedEmail.trim().toLowerCase();
    if (!typedPassword) {
      setAuthError("Please enter your password.");
      return;
    }
    setAuthLoading(true);
    try {
      const res = await checkPasswordSignIn(email, typedPassword, "driver");
      if (res.success && res.user) {
        setDriverUser(res.user);
        setIsOnline(true);
        resetAuthModalStates();
      } else {
        setAuthError(res.message || "Failed password check.");
      }
    } catch (err: any) {
      setAuthError(err.message || "Sign in failed.");
    }
    setAuthLoading(false);
  };

  // ── Sign Up ────────────────────────────────────────────────────────────────
  const handleEmailSignUp = async () => {
    setAuthError("");
    const email = typedEmail.trim().toLowerCase();
    if (!typedName.trim() || !typedPhone.trim() || !typedDob || !email || !typedPassword) {
      setAuthError("Please fill in all registration fields.");
      return;
    }
    if (typedPassword.length < 6) {
      setAuthError("Password must be at least 6 characters long.");
      return;
    }
    setAuthLoading(true);
    try {
      const res = await registerDriver(typedName.trim(), email, typedPhone.trim(), typedDob, typedPassword);
      if (res.success && res.user) {
        setDriverUser(res.user);
        setIsOnline(true);
        resetAuthModalStates();
        addAuditLog(`New delivery partner ${res.user.name} registered.`, "success");

        // Send welcome email via SMTP
        sendPremiumEmail(
          res.user.email,
          "[Flavour Folds] Delivery Partner Registered! 🚴",
          `Welcome to the Team, ${res.user.name}!`,
          `Hi ${res.user.name},<br><br>Your Delivery Partner account at Flavour Folds has been created successfully! You can now accept deliveries and earn payouts.<br><br>Drive safely! 🎉`
        );
      } else {
        setAuthError(res.message || "Sign up failed.");
      }
    } catch (err: any) {
      setAuthError(err.message || "Registration failed.");
    }
    setAuthLoading(false);
  };

  // ── Google Sign-In ────────────────────────────────────────────────────────
  const handleGoogleSignIn = async () => {
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await googleSignInDriver();
      if (!res.success || !res.user) {
        setAuthError(res.message || "Google sign-in failed.");
        setAuthLoading(false);
        return;
      }
      if (res.isNew) {
        setGoogleNewUser(res.user);
        setGooglePhone("");
        setGoogleDob("");
        setGoogleProfileStep(true);
      } else {
        setDriverUser(res.user);
        setIsOnline(true);
        resetAuthModalStates();
        sendPremiumEmail(
          res.user.email,
          "[Flavour Folds] Partner Signed In via Google",
          `Welcome back, ${res.user.name}!`,
          `Hi ${res.user.name},<br><br>You've signed in to Flavour Folds with Google. You're now online. 🚴`
        );
      }
    } catch (err: any) {
      setAuthError(err.message);
    }
    setAuthLoading(false);
  };

  // ── Complete Google profile ───────────────────────────────────────────────
  const handleCompleteGoogleProfile = async () => {
    setAuthError("");
    if (!googlePhone.trim() || !googleDob) {
      setAuthError("Please fill in your phone number and date of birth.");
      return;
    }
    setAuthLoading(true);
    try {
      const key = googleNewUser.uid;
      const updatedProfile = { ...googleNewUser, phone: googlePhone.trim(), dateOfBirth: googleDob };
      await set(ref(database, `users/drivers/${key}`), updatedProfile);
      await update(ref(database, `drivers/${key}`), { name: updatedProfile.name, phone: updatedProfile.phone, status: "ONLINE" });
      setDriverUser(updatedProfile);
      setIsOnline(true);
      setGoogleProfileStep(false);
      setGoogleNewUser(null);
      resetAuthModalStates();
      addAuditLog(`Google partner ${updatedProfile.name} completed profile.`, "success");

      sendPremiumEmail(
        updatedProfile.email,
        "[Flavour Folds] Partner Account Ready! 🚴",
        `Welcome, ${updatedProfile.name}!`,
        `Hi ${updatedProfile.name},<br><br>Your delivery partner account is all set up. Start accepting jobs and earn today! 🎉`
      );
    } catch (err: any) {
      setAuthError(err.message);
    }
    setAuthLoading(false);
  };

  const resetAuthModalStates = () => {
    setTypedEmail("");
    setTypedPassword("");
    setTypedName("");
    setTypedPhone("");
    setTypedDob("");
    setEmailChecked(false);
    setOtpRequested(false);
    setTypedOtpCode("");
    setSignInMethod("otp");
  };

  // Doorstep Handover Trigger
  const handleSendDoorstepOtpTrigger = (orderId: string) => {
    const generatedCode = String(Math.floor(1000 + Math.random() * 9000));
    update(ref(database, `orders/${orderId}`), { deliveryOtp: generatedCode });

    const targetOrder = orders.find(o => o.id === orderId);
    const customerEmail = customerUser?.email || "snehasishxofficial@gmail.com";
    
    sendPremiumEmail(
      customerEmail,
      `[Flavour Folds] Doorstep Handover OTP: ${generatedCode}`,
      "Confirm Delivery at Doorstep",
      `Hi ${targetOrder?.customerName || "Customer"},<br><br>Our courier partner <b>${currentDriver.name}</b> has arrived at your address!<br><br>Please share this 4-digit verification code to complete your doorstep food handover:<br><br><span style="font-size: 26px; font-weight: 800; color: #ea580c; tracking: 3px; background-color: #fef3c7; padding: 10px 20px; border-radius: 12px; display: inline-block; margin: 10px 0;">${generatedCode}</span>`
    );

    addAuditLog(` doorstep verification OTP dispatched to ${customerEmail}.`, "success");
    setTypedDoorstepOtp("");
    setDoorstepOtpError("");
    setIsDoorstepModalOpen(true);
  };

  if (!driverUser) {
    return (
      <div className="min-h-[500px] flex items-center justify-center py-10 px-4">
        <div className="max-w-md w-full bg-white border border-slate-100 rounded-[32px] p-8 shadow-xl text-center space-y-6">
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 bg-gradient-to-tr from-amber-500 to-orange-600 rounded-[24px] flex items-center justify-center shadow-lg">
              <Bike className="w-10 h-10 text-white animate-bounce" />
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-slate-800 tracking-tight">Eecosystem Dispatch</span>
              <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase block mt-0.5">Courier Partner Portal</span>
            </div>
          </div>

          <div className="text-center space-y-1">
            <p className="text-xs text-slate-400">
              {!emailChecked
                ? "Enter your email to join dispatch or log in"
                : authTab === "signin"
                ? "Sign in to your partner hub"
                : "Create your delivery partner account"}
            </p>
          </div>

          {!emailChecked ? (
            <div className="space-y-4">
              <div className="space-y-1 text-xs text-left">
                <label className="font-bold text-slate-700 block">Registered Email</label>
                <input type="email" placeholder="partner@flavourfolds.com" value={typedEmail}
                  onChange={e => setTypedEmail(e.target.value)}
                  className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold" />
              </div>

              {authError && (
                <div className="p-3 bg-red-50 text-red-650 rounded-xl text-center font-bold font-mono text-xs border border-red-100">
                  {authError}
                </div>
              )}

              <button onClick={handleEmailCheck} disabled={authLoading}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-extrabold rounded-xl transition text-xs cursor-pointer shadow-xs">
                {authLoading ? "Checking register..." : "Continue"}
              </button>

              {/* Divider */}
              <div className="flex items-center gap-3 py-1">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-xs text-slate-400 font-medium">or</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              {/* Google Sign-In */}
              <button onClick={handleGoogleSignIn} disabled={authLoading}
                className="w-full flex items-center justify-center gap-3 py-3 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-60 rounded-xl transition shadow-sm text-xs font-semibold text-slate-700 cursor-pointer">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </button>
            </div>
          ) : (
            <div className="space-y-4 text-xs text-left">
              <div className="p-3 bg-slate-50 border rounded-xl flex items-center justify-between">
                <span className="text-slate-600 font-medium truncate">Email: <b className="text-slate-800 font-bold">{typedEmail}</b></span>
                <button onClick={() => setEmailChecked(false)} className="text-[10px] text-orange-600 font-bold hover:underline shrink-0">Change</button>
              </div>

              {authTab === "signin" ? (
                <div className="space-y-4">
                  {/* Selector tabs */}
                  <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-2xl">
                    <button onClick={() => { setSignInMethod("otp"); setAuthError(""); }}
                      className={`py-2 text-[11px] font-bold rounded-xl transition cursor-pointer ${signInMethod === "otp" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500"}`}>
                      🔑 OTP Sign In
                    </button>
                    <button onClick={() => { setSignInMethod("password"); setAuthError(""); }}
                      className={`py-2 text-[11px] font-bold rounded-xl transition cursor-pointer ${signInMethod === "password" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500"}`}>
                      🔒 Password Sign In
                    </button>
                  </div>

                  {signInMethod === "otp" ? (
                    <div className="space-y-4">
                      {!otpRequested ? (
                        <button onClick={handleSendAuthOtp} disabled={authLoading}
                          className="w-full py-3 bg-orange-500 hover:bg-orange-650 disabled:opacity-60 text-white font-extrabold rounded-xl transition text-xs cursor-pointer shadow-xs">
                          {authLoading ? "Sending OTP..." : "Send Verification OTP"}
                        </button>
                      ) : (
                        <div className="space-y-4">
                          <div className="p-3 bg-orange-50 text-orange-850 border border-orange-100 rounded-xl leading-relaxed text-center font-bold">
                            🔑 Code sent! Check your inbox for the 4-digit code.
                          </div>
                          <div className="space-y-1">
                            <label className="font-bold text-slate-700 block">Enter 4-Digit Code</label>
                            <input type="text" maxLength={4} placeholder="e.g. 5183" value={typedOtpCode}
                              onChange={e => setTypedOtpCode(e.target.value.replace(/\D/g, ""))}
                              className="w-full p-3 bg-slate-50 border rounded-xl text-center font-mono font-bold text-lg tracking-widest focus:bg-white outline-none text-slate-750" />
                          </div>

                          <button onClick={handleVerifyAuthOtp} disabled={authLoading}
                            className="w-full py-3 bg-orange-500 hover:bg-orange-650 disabled:opacity-60 text-white font-extrabold rounded-xl transition text-xs cursor-pointer shadow-xs">
                            {authLoading ? "Verifying..." : "Confirm OTP & Log In"}
                          </button>
                          <button onClick={() => setOtpRequested(false)} className="w-full text-center text-[10px] text-slate-400 font-bold hover:underline">
                            Resend Code
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-700 block">Enter Password</label>
                        <input type="password" placeholder="Your password" value={typedPassword}
                          onChange={e => setTypedPassword(e.target.value)}
                          className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold" />
                      </div>
                      <button onClick={handlePasswordSignIn} disabled={authLoading}
                        className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-extrabold rounded-xl transition text-xs cursor-pointer shadow-xs">
                        {authLoading ? "Logging in..." : "Log In"}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Sign Up Form */
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Full Name</label>
                    <input type="text" placeholder="Your full name" value={typedName}
                      onChange={e => setTypedName(e.target.value)}
                      className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Phone Contact</label>
                    <input type="tel" placeholder="+91 XXXXXXXXXX" value={typedPhone}
                      onChange={e => setTypedPhone(e.target.value)}
                      className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Date of Birth</label>
                    <input type="date" value={typedDob}
                      onChange={e => setTypedDob(e.target.value)}
                      className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Choose Password</label>
                    <input type="password" placeholder="Min. 6 characters" value={typedPassword}
                      onChange={e => setTypedPassword(e.target.value)}
                      className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold" />
                  </div>

                  <button onClick={handleEmailSignUp} disabled={authLoading}
                    className="w-full mt-2 py-3 bg-orange-500 hover:bg-orange-650 disabled:opacity-60 text-white font-extrabold rounded-xl transition shadow-xs text-xs cursor-pointer">
                    {authLoading ? "Registering..." : "Create Account & Sign Up"}
                  </button>
                </div>
              )}

              {authError && (
                <div className="p-3 bg-red-50 text-red-650 rounded-xl text-center font-bold font-mono border border-red-100 text-xs">
                  {authError}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 select-none">
      {/* Driver Persona Header Switcher & Status */}
      <div className="bg-slate-900 text-white rounded-3xl p-5 md:p-6 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-slate-850 shrink-0 overflow-hidden border-2 border-orange-500">
            <img 
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150"
              alt="Active Courier Driver Profile"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-orange-400 font-mono font-bold tracking-wider">ACTIVE DISPATCH CONSOLE</span>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold font-mono px-1.5 py-0.5 rounded flex items-center gap-1">
                <UserCheck className="w-3 h-3" />
                <span>KYC VERIFIED</span>
              </span>
            </div>
            
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-sm font-bold text-white">{driverUser.name}</span>
              <div className="flex items-center gap-1 text-xs text-amber-400 ml-2">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span className="font-bold">{currentDriver.rating} Rating</span>
              </div>
            </div>
          </div>
        </div>

        {/* Status Toggles and indicators */}
        <div className="flex flex-wrap items-center gap-3 self-end md:self-auto justify-end">
          <div className="text-right">
            <span className="text-[10px] font-mono text-slate-400 block">GPS TRANSMITTER STATUS</span>
            <span className={`text-xs font-bold ${isOnline ? "text-emerald-400" : "text-rose-450"}`}>
              {isOnline ? "● ONLINE & BROADCASTING" : "○ SHIFT DISCONNECTED"}
            </span>
          </div>

          <button
            onClick={handleToggleOnline}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
              isOnline 
                ? "bg-rose-500 hover:bg-rose-600 text-white" 
                : "bg-emerald-500 hover:bg-emerald-600 text-white"
            }`}
          >
            {isOnline ? "Go Offline" : "Go Online"}
          </button>

          <button
            onClick={driverLogout}
            className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Sub Tabs: Deliveries and Profile */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => setActivePortalTab("deliveries")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition ${
            activePortalTab === "deliveries"
              ? "border-orange-500 text-orange-600 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Bike className="w-4 h-4" />
          <span>Active Deliveries & Jobs</span>
        </button>
        <button
          onClick={() => setActivePortalTab("profile")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition ${
            activePortalTab === "profile"
              ? "border-orange-500 text-orange-600 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <User className="w-4 h-4" />
          <span>Edit Profile & Account</span>
        </button>
      </div>

      {activePortalTab === "deliveries" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Active contract navigation */}
          <div className="lg:col-span-8 space-y-6">
            
            {activeDelivery ? (
              <div className="bg-white border rounded-3xl p-5 md:p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b pb-3">
                  <div className="flex items-center gap-2">
                    <Play className="w-5 h-5 text-orange-500 animate-pulse" />
                    <h3 className="text-sm font-extrabold text-slate-800 uppercase tracking-tight">
                      {activeDelivery.driverId ? "NAVIGATING ACTIVE CONTRACT" : "PENDING DISPATCH APPROVAL"}
                    </h3>
                  </div>
                  <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full uppercase ${
                    activeDelivery.driverId ? "bg-indigo-100 text-indigo-850" : "bg-amber-100 text-amber-850"
                  }`}>
                    {activeDelivery.driverId ? activeDelivery.status : "Waiting Admin Authorization"}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-sans text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border">
                    <span className="text-[10px] font-medium text-slate-400 block uppercase font-mono">Kitchen Pickup Location</span>
                    <span className="font-bold text-slate-700">Flavour Folds Kitchen</span>
                    <p className="text-[10px] text-slate-500 mt-1">Status: <b className="text-orange-600">{activeDelivery.status}</b></p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border">
                    <span className="text-[10px] font-medium text-slate-400 block uppercase font-mono">Customer Drop Location</span>
                    <span className="font-bold text-slate-700 truncate block">{activeDelivery.customerName}</span>
                    <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">{activeDelivery.address}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border">
                    <span className="text-[10px] font-medium text-slate-400 block uppercase font-mono font-bold">COMPENSATION EARNED</span>
                    <span className="font-bold text-green-700 text-sm">${(activeDelivery.deliveryFee + 5.00).toFixed(2)} cashout</span>
                    <p className="text-[10px] text-slate-400 mt-0.5">Includes base + guaranteed tips</p>
                  </div>
                </div>

                <div className="bg-amber-50/50 border border-amber-100 rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-amber-600" />
                    <span>Ecosystem Delivery Sequence Steps</span>
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-[11px]">
                    <div className={`p-2 rounded-xl flex items-center gap-1.5 border ${
                      activeDelivery.driverId 
                        ? "bg-green-50 border-green-200 text-green-800 font-bold" 
                        : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>1. Admin Accepted</span>
                    </div>

                    <div className={`p-2 rounded-xl flex items-center gap-1.5 border ${
                      activeDelivery.reachedKitchen 
                        ? "bg-green-50 border-green-200 text-green-800 font-bold" 
                        : activeDelivery.driverId 
                          ? "bg-amber-50 border-amber-200 text-amber-800 animate-pulse font-bold" 
                          : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>2. Reached Kitchen</span>
                    </div>

                    <div className={`p-2 rounded-xl flex items-center gap-1.5 border ${
                      activeDelivery.status === OrderStatus.PICKED_UP || activeDelivery.status === OrderStatus.DELIVERED || activeDelivery.status === OrderStatus.ARRIVED
                        ? "bg-green-50 border-green-200 text-green-800 font-bold" 
                        : activeDelivery.reachedKitchen && activeDelivery.pickupOtpRequested
                          ? "bg-amber-50 border-amber-200 text-amber-800 animate-pulse font-bold" 
                          : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>3. Food Picked Up</span>
                    </div>

                    <div className={`p-2 rounded-xl flex items-center gap-1.5 border ${
                      activeDelivery.status === OrderStatus.DELIVERED
                        ? "bg-green-50 border-green-200 text-green-800 font-bold"
                        : activeDelivery.status === OrderStatus.ARRIVED || activeDelivery.status === OrderStatus.PICKED_UP
                          ? "bg-amber-50 border-amber-200 text-amber-800 animate-pulse font-bold"
                          : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>4. Delivered with OTP</span>
                    </div>
                  </div>
                </div>

                {/* Vector Map Simulation */}
                <div className="relative bg-slate-950 rounded-2xl h-64 overflow-hidden text-white p-4 flex flex-col justify-between">
                  <div className="absolute inset-0 bg-neutral-900 opacity-80"></div>
                  
                  <div className="relative z-10 font-mono text-[9px] bg-neutral-900/90 backdrop-blur-sm self-start p-2 rounded border border-neutral-700 text-orange-400 flex flex-col">
                    <span>🛰️ FLAVOUR FOLDS GLOBAL DISPATCH SYSTEM OVERWATCH</span>
                    <span>COURIER: {currentDriver.coords?.lat.toFixed(4) || "0"}, {currentDriver.coords?.lng.toFixed(4) || "0"}</span>
                    <span>CUSTOMER: {activeDelivery.gpsCoordinates.lat.toFixed(4)}, {activeDelivery.gpsCoordinates.lng.toFixed(4)}</span>
                  </div>

                  <div className="relative z-10 w-full flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mt-auto">
                    <div className="flex gap-2">
                      {activeDelivery.driverId && activeDelivery.status !== OrderStatus.ARRIVED && (
                        <button
                          onClick={() => simulateDriverDrift(activeDelivery.id)}
                          className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-slate-900 text-xs font-bold rounded-lg transition shadow-md flex items-center gap-1.5 cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5 animate-spin" />
                          <span>Simulate GPS Movement</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {!activeDelivery.driverId ? (
                        <div className="text-xs bg-amber-900/50 text-amber-300 border border-amber-800 px-3.5 py-2 rounded-xl font-bold animate-pulse text-center">
                          Waiting for Admin to accept contract assignment...
                        </div>
                      ) : !activeDelivery.reachedKitchen ? (
                        <button
                          onClick={() => courierReachedKitchen(activeDelivery.id)}
                          className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 font-extrabold text-neutral-900 text-xs rounded-xl transition shadow-lg flex items-center gap-1.5 cursor-pointer"
                        >
                          <MapPin className="w-4 h-4 animate-bounce" />
                          <span>I Reached Kitchen Store</span>
                        </button>
                      ) : activeDelivery.status !== OrderStatus.PICKED_UP ? (
                        <div className="bg-slate-900 p-4 border border-slate-800 rounded-2xl space-y-3 w-full md:w-80 text-left">
                          <span className="text-[10px] font-mono text-slate-400 block uppercase">🔑 Kitchen Pickup OTP Handoff</span>
                          
                          {!activeDelivery.pickupOtpRequested ? (
                            <button
                              onClick={() => courierRequestPickupOtp(activeDelivery.id)}
                              className="w-full py-2 bg-orange-500 hover:bg-orange-600 text-slate-950 font-bold text-xs rounded-lg transition cursor-pointer"
                            >
                              Request Pickup OTP
                            </button>
                          ) : (
                            <div className="space-y-2">
                              <input
                                type="text"
                                maxLength={4}
                                placeholder="Enter Pickup OTP"
                                value={pickupOtpInput}
                                onChange={(e) => setPickupOtpInput(e.target.value.replace(/\D/g, ""))}
                                className="w-full p-2 border bg-slate-950 text-white font-mono text-center text-sm rounded-lg focus:outline-none focus:border-orange-500"
                              />
                              {pickupOtpError && <p className="text-[9px] text-red-500 font-bold text-center">{pickupOtpError}</p>}
                              
                              <button
                                onClick={() => {
                                  setPickupOtpError("");
                                  const matches = courierVerifyPickupOtp(activeDelivery.id, pickupOtpInput);
                                  if (matches) {
                                    setPickupOtpInput("");
                                  } else {
                                    setPickupOtpError("Invalid OTP. Try again or check email outbox below.");
                                  }
                                }}
                                className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-lg transition cursor-pointer"
                              >
                                Confirm Pickup Handoff
                              </button>
                            </div>
                          )}
                        </div>
                      ) : activeDelivery.status === OrderStatus.PICKED_UP ? (
                        <button
                          onClick={() => {
                            updateOrderStatus(activeDelivery.id, OrderStatus.ARRIVED);
                            addAuditLog(`Driver arrived at customer doorstep for order ${activeDelivery.id}`, "info");
                          }}
                          className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 font-extrabold text-neutral-900 text-xs rounded-xl transition shadow-lg cursor-pointer"
                        >
                          I Arrived at Drop Address
                        </button>
                      ) : (
                        <div className="flex flex-col gap-2 w-full md:w-80">
                          <button
                            onClick={() => {
                              handleSendDoorstepOtpTrigger(activeDelivery.id);
                            }}
                            className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 font-extrabold text-white text-xs rounded-xl transition shadow-lg flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <KeyRound className="w-4 h-4" />
                            <span>🔒 Complete Handover with OTP</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white border rounded-3xl p-8 shadow-sm text-center space-y-3">
                <Compass className="w-12 h-12 text-slate-300 mx-auto animate-pulse" />
                <h3 className="text-sm font-bold text-slate-600">No active navigation contract</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Once you accept a pending job from the adjacent queue, real-time routing details, step navigators, and customer coordinate indicators will render in this panel.
                </p>
              </div>
            )}

            {/* Earnings History */}
            <div className="bg-white border rounded-3xl p-5 md:p-6 shadow-sm space-y-4">
              <h3 className="text-sm font-extrabold text-slate-800">Your Operational History & Earnings Logs</h3>
              <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto pr-1">
                {orders.filter(o => o.driverId === activeDriverId && o.status === OrderStatus.DELIVERED).length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-400 font-sans">
                    No deliveries accomplished on this session yet. Complete contracts to secure payouts!
                  </div>
                ) : (
                  orders
                    .filter(o => o.driverId === activeDriverId && o.status === OrderStatus.DELIVERED)
                    .map((o) => (
                      <div key={o.id} className="py-2.5 flex items-center justify-between text-xs font-sans animate-fade-in">
                        <div>
                          <span className="font-bold text-slate-800">Order ID: {o.id}</span>
                          <span className="text-[10px] text-slate-400 block">{o.address}</span>
                        </div>
                        <div className="text-right font-mono">
                          <span className="font-extrabold text-emerald-600">+${(o.deliveryFee + 5.0).toFixed(2)}</span>
                          <span className="text-[9px] text-slate-400 block pb-0.5">OTP Verified</span>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

          </div>

          {/* Right Column: Earnings dashboard status */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-50 border rounded-3xl p-5 space-y-4">
              <h3 className="text-sm font-extrabold text-slate-800">Financial Overview</h3>
              <div className="p-4 bg-gradient-to-r from-orange-500 to-red-650 rounded-2xl text-white flex justify-between items-center shadow-sm">
                <div>
                  <span className="text-[10px] font-mono text-white/70 uppercase font-bold">DISPATCH OVERDRAW NET</span>
                  <div className="text-2xl font-black">${currentDriver.wallet.toFixed(2)}</div>
                </div>
                <Wallet className="w-8 h-8 text-white/30" />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white p-3 rounded-xl border text-left">
                  <span className="text-slate-400 block text-[10px] font-semibold">Today's Wallet</span>
                  <span className="font-extrabold text-slate-800 text-sm">${currentDriver.earnings.toFixed(2)}</span>
                </div>
                <div className="bg-white p-3 rounded-xl border text-left">
                  <span className="text-slate-400 block text-[10px] font-semibold">Avg speedtime</span>
                  <span className="font-extrabold text-slate-800 text-sm">3.4 km / min</span>
                </div>
              </div>
            </div>

            <div className="bg-white border rounded-3xl p-5 space-y-4">
              <div className="flex items-center gap-1.5">
                <Award className="w-5 h-5 text-orange-500 animate-bounce" />
                <h3 className="text-sm font-extrabold text-slate-800">Shift Incentives Progression</h3>
              </div>
              <p className="text-xs text-slate-405 leading-relaxed">Complete 3 orders to unlock a $15 supplementary hazard incentive!</p>
              
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-baseline">
                  <span className="text-slate-600">Completed jobs:</span>
                  <span className="font-bold text-slate-900">
                    {orders.filter(o => o.driverId === activeDriverId && o.status === OrderStatus.DELIVERED).length} / 3
                  </span>
                </div>

                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-orange-500 to-emerald-500 rounded-full transition-all duration-300"
                    style={{ 
                      width: `${Math.min(100, (orders.filter(o => o.driverId === activeDriverId && o.status === OrderStatus.DELIVERED).length / 3) * 100)}%` 
                    }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Queue of Dispatch jobs */}
            <div className="bg-white border rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-800">Available Dispatches</h3>
                <span className="bg-orange-100 text-orange-850 font-mono text-[9px] font-bold px-2 py-0.5 rounded-full">
                  {availableOrders.length} OPEN JOBS
                </span>
              </div>

              {availableOrders.length === 0 ? (
                <div className="bg-slate-50 border border-dashed border-slate-200 text-center py-8 rounded-2xl px-4">
                  <Bell className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                  <h4 className="text-[11px] font-bold text-slate-500">Queue is quiet</h4>
                  <p className="text-[10px] text-slate-400 mt-1">Pending user orders will automatically stream here. Check back soon!</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {availableOrders.map((order) => (
                    <div key={order.id} className="bg-slate-50 border rounded-2xl p-3 space-y-2 text-left">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-800">Order ID: {order.id}</span>
                        <span className="text-xs font-bold text-green-700">${(order.deliveryFee + 5.0).toFixed(2)} payout</span>
                      </div>
                      
                      <div className="space-y-1 text-[11px] text-slate-500 leading-snug">
                        <div className="flex gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span className="line-clamp-1">{order.address}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleApplyForJob(order.id)}
                        className="w-full py-1.5 bg-slate-900 hover:bg-slate-850 text-white text-[11px] font-bold rounded-lg transition cursor-pointer"
                      >
                        Accept Delivery Offer
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activePortalTab === "profile" && (
        <div className="w-full max-w-md mx-auto bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-sm animate-fade-in my-6">
          <div className="text-center space-y-1">
            <h3 className="text-lg font-black text-slate-800">Delivery Partner Profile</h3>
            <p className="text-xs text-slate-400">Update your details or delete your partner account status</p>
          </div>

          <div className="space-y-4 text-xs text-left">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Full Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none font-bold text-slate-700"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Phone Number</label>
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none font-bold text-slate-700"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Date of Birth</label>
              <input
                type="date"
                value={editDob}
                onChange={(e) => setEditDob(e.target.value)}
                className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none font-bold text-slate-75"
              />
            </div>

            {profileMsg && (
              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-center font-bold">
                {profileMsg}
              </div>
            )}

            {profileError && (
              <div className="p-3 bg-red-50 text-red-650 rounded-xl text-center font-bold">
                {profileError}
              </div>
            )}

            <button
              onClick={async () => {
                setProfileMsg("");
                setProfileError("");
                const res = await updateProfileDetails("driver", editName, editPhone, editDob);
                if (res.success) {
                  setProfileMsg("Profile updated successfully!");
                } else {
                  setProfileError(res.message || "Failed to update profile.");
                }
              }}
              className="w-full py-3 bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-xl transition shadow-sm cursor-pointer"
            >
              Save Profile Updates
            </button>

            <div className="border-t pt-4 mt-4 space-y-3">
              <span className="font-bold text-red-600 block text-xs">Danger Zone</span>
              <p className="text-[10px] text-slate-400">Deleting your partner account is permanent and wipes all profile and wallet details. You will need to register again to deliver.</p>
              <button
                onClick={async () => {
                  if (window.confirm("Are you absolutely sure you want to delete your partner account?")) {
                    const res = await deleteAccount("driver");
                    if (!res.success) {
                      setProfileError(res.message || "Failed to delete account.");
                    }
                  }
                }}
                className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-250 font-bold rounded-xl transition cursor-pointer"
              >
                Delete Account permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Doorstep OTP Verification Modal */}
      {isDoorstepModalOpen && activeDelivery && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setIsDoorstepModalOpen(false)}></div>
          <div className="bg-white rounded-3xl w-full max-w-sm border p-6 relative z-10 space-y-4 text-center">
            <h3 className="text-sm font-bold text-slate-800">Doorstep Handover Verification</h3>
            <p className="text-xs text-slate-400">Enter the 4-digit code provided by the customer to confirm delivery.</p>
            
            <input
              type="text"
              maxLength={4}
              placeholder="xxxx"
              value={typedDoorstepOtp}
              onChange={(e) => setTypedDoorstepOtp(e.target.value.replace(/\D/g, ""))}
              className="w-32 p-3 text-center text-xl font-bold bg-slate-50 border rounded-xl focus:outline-none"
            />
            {doorstepOtpError && <p className="text-[9px] text-red-500 font-bold">{doorstepOtpError}</p>}
            
            <div className="flex gap-2">
              <button
                onClick={() => setIsDoorstepModalOpen(false)}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const matched = courierSubmitDeliveryOtp(activeDelivery.id, typedDoorstepOtp);
                  if (matched) {
                    setIsDoorstepModalOpen(false);
                    setTypedDoorstepOtp("");
                    addAuditLog(`Delivered order ${activeDelivery.id} successfully at doorstep via OTP.`, "success");
                  } else {
                    setDoorstepOtpError("Incorrect code. Verify with customer or check SMTP outbox.");
                  }
                }}
                className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-bold"
              >
                Verify & Complete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
