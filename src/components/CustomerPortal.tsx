/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { MenuItem, CustomizationOption, OrderStatus } from "../types";
import { 
  Search, ShoppingBag, Plus, Minus, X, Star, Utensils,
  MapPin, Check, Gift, ArrowRight, Clock, MessageSquare, Send, 
  Bike, ShieldCheck, AlertCircle, Sparkles, Navigation, User
} from "lucide-react";
import { database, auth as fbAuth, googleProvider, signInWithPopup, signInWithEmailAndPassword } from "../firebase";
import { ref, get, set } from "firebase/database";

export const CustomerPortal: React.FC = () => {
  const {
    menuItems,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    checkout,
    orders,
    rateOrder,
    loyaltyPoints,
    referralCode,
    hasSubscribedMembership,
    setHasSubscribedMembership,
    customerLocation,
    setCustomerLocation,
    detectedLocationName,
    setDetectedLocationName,
    savedAddresses,
    addSavedAddress,
    supportTickets,
    createNewTicket,
    sendChatMessage,
    activeSupportTicket,
    addAuditLog,
    simulateDriverDrift,

    // AUTH & DATABASE HOOKS
    customerUser,
    setCustomerUser,
    customerLogout,
    sendPremiumEmail,
    registerCustomer,
    googleSignInCustomer,
    updateProfileDetails,
    deleteAccount,
    rateMenuItem,
    checkEmailExists,
    sendAuthOtp,
    verifyAuthOtp,
    checkPasswordSignIn
  } = useApp();
  const [activeTab, setActiveTab] = useState<"menu" | "orders" | "rewards" | "support" | "profile">("menu");

  // Auth modal state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [typedEmail, setTypedEmail] = useState("");
  const [typedPassword, setTypedPassword] = useState("");
  const [typedName, setTypedName] = useState("");
  const [typedPhone, setTypedPhone] = useState("");
  const [typedDob, setTypedDob] = useState("");
  const [typedPreference, setTypedPreference] = useState<"veg" | "non-veg">("veg");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Dynamic progressive auth state hooks
  const [emailChecked, setEmailChecked] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const [typedOtpCode, setTypedOtpCode] = useState("");
  const [signInMethod, setSignInMethod] = useState<"password" | "otp">("otp");

  // Google new-user profile completion step
  const [googleNewUser, setGoogleNewUser] = useState<any>(null);
  const [googleProfileStep, setGoogleProfileStep] = useState(false);
  const [googlePhone, setGooglePhone] = useState("");
  const [googleDob, setGoogleDob] = useState("");
  const [googlePreference, setGooglePreference] = useState<"veg" | "non-veg">("veg");

  // Profile Editing State
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editDob, setEditDob] = useState("");
  const [editPreference, setEditPreference] = useState<"veg" | "non-veg">("veg");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");

  // Sync profile details when customerUser changes
  useEffect(() => {
    if (customerUser) {
      setEditName(customerUser.name || "");
      setEditPhone(customerUser.phone || "");
      setEditDob(customerUser.dateOfBirth || "");
      setEditPreference(customerUser.foodPreference || "veg");
    }
  }, [customerUser]);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  // Selection state for item customization modal
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [customSize, setCustomSize] = useState<CustomizationOption | null>(null);
  const [customExtras, setCustomExtras] = useState<CustomizationOption[]>([]);
  const [specialInstructions, setSpecialInstructions] = useState("");

  // Cart Slider open state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState("");
  const [orderMethod, setOrderMethod] = useState<"immediate" | "scheduled">("immediate");
  const [scheduledTime, setScheduledTime] = useState("18:30");
  const [selectedPayment, setSelectedPayment] = useState("Credit / Debit Card");

  // Location Selector states
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [newAddrLabel, setNewAddrLabel] = useState("");
  const [newAddrText, setNewAddrText] = useState("");

  // Customer support ticket modal state
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMessage, setTicketMessage] = useState("");
  const [isOpeningTicket, setIsOpeningTicket] = useState(false);
  const [supportText, setSupportText] = useState("");

  // Feedback fields for delivered orders
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState("");

  const categories = ["All", "Signature Burgers", "Gourmet Pizzas", "Healthy Bowls", "Family Meals", "Kids Menu", "Desserts"];

  // Handle customization add-to-cart
  const triggerAddToCart = () => {
    if (!customerUser) {
      addAuditLog("Action Blocked: Authentication required to order.", "warning");
      setIsAuthModalOpen(true);
      return;
    }
    if (!selectedItem) return;
    addToCart(selectedItem, customSize, customExtras, specialInstructions);
    setSelectedItem(null); // Close modal
    setIsCartOpen(true); // Open slider to show feedback
  };

  const handleOpenCustomizer = (item: MenuItem) => {
    if (!customerUser) {
      addAuditLog("Action Blocked: Sign in first to configure dish preferences.", "warning");
      setIsAuthModalOpen(true);
      return;
    }
    setSelectedItem(item);
    setCustomSize(item.customizations?.sizes ? item.customizations.sizes[0] : null);
    setCustomExtras([]);
    setSpecialInstructions("");
  };

  const toggleExtra = (extra: CustomizationOption) => {
    if (customExtras.some(e => e.name === extra.name)) {
      setCustomExtras(prev => prev.filter(e => e.name !== extra.name));
    } else {
      setCustomExtras(prev => [...prev, extra]);
    }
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
      const exists = await checkEmailExists(email, "customer");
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
  const handleSendOtp = async () => {
    setAuthError("");
    const email = typedEmail.trim().toLowerCase();
    setAuthLoading(true);
    try {
      await sendAuthOtp(email, "customer");
      setOtpRequested(true);
      setTypedOtpCode("");
    } catch (err: any) {
      setAuthError(err.message || "Failed to transmit OTP code.");
    }
    setAuthLoading(false);
  };

  // ── Verify OTP login ───────────────────────────────────────────────────────
  const handleVerifyOtp = async () => {
    setAuthError("");
    const email = typedEmail.trim().toLowerCase();
    if (!typedOtpCode.trim()) {
      setAuthError("Please enter the 4-digit code sent to your email.");
      return;
    }
    setAuthLoading(true);
    try {
      const res = await verifyAuthOtp(email, typedOtpCode.trim(), "customer");
      if (res.success && res.user) {
        setCustomerUser(res.user);
        setIsAuthModalOpen(false);
        resetAuthModalStates();
      } else {
        setAuthError(res.message || "Invalid OTP verification code.");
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
      const res = await checkPasswordSignIn(email, typedPassword, "customer");
      if (res.success && res.user) {
        setCustomerUser(res.user);
        setIsAuthModalOpen(false);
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
      const res = await registerCustomer(typedName.trim(), email, typedPhone.trim(), typedDob, typedPreference, typedPassword);
      if (res.success && res.user) {
        setCustomerUser(res.user);
        setIsAuthModalOpen(false);
        resetAuthModalStates();
        addAuditLog(`New customer ${res.user.name} registered.`, "success");

        // Send welcome email via SMTP
        sendPremiumEmail(
          res.user.email,
          "[Flavour Folds] Account Registered successfully! 🎉",
          `Welcome to the fold, ${res.user.name}!`,
          `Hi ${res.user.name},<br><br>Your Flavour Folds account has been created successfully! You can browse the menu, add items to your cart, and track gourmet orders in real time.<br><br>Happy dining! 🍔`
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
      const res = await googleSignInCustomer();
      if (!res.success || !res.user) {
        setAuthError(res.message || "Google sign-in failed.");
        setAuthLoading(false);
        return;
      }
      if (res.isNew) {
        // New Google user — collect missing profile fields
        setGoogleNewUser(res.user);
        setGooglePhone("");
        setGoogleDob("");
        setGooglePreference("veg");
        setGoogleProfileStep(true);
      } else {
        setCustomerUser(res.user);
        setIsAuthModalOpen(false);
        resetAuthModalStates();
        sendPremiumEmail(
          res.user.email,
          "[Flavour Folds] Signed in with Google",
          `Welcome back, ${res.user.name}!`,
          `Hi ${res.user.name},<br><br>You've signed in to Flavour Folds using your Google account. Let's get ordering! 🍔`
        );
      }
    } catch (err: any) {
      setAuthError(err.message);
    }
    setAuthLoading(false);
  };

  // ── Complete Google profile (new users) ───────────────────────────────────
  const handleCompleteGoogleProfile = async () => {
    setAuthError("");
    if (!googlePhone.trim() || !googleDob) {
      setAuthError("Please fill in your phone number and date of birth.");
      return;
    }
    setAuthLoading(true);
    try {
      const key = googleNewUser.uid;
      const updatedProfile = { ...googleNewUser, phone: googlePhone.trim(), dateOfBirth: googleDob, foodPreference: googlePreference };
      await set(ref(database, `users/customers/${key}`), updatedProfile);
      setCustomerUser(updatedProfile);
      setGoogleProfileStep(false);
      setGoogleNewUser(null);
      setIsAuthModalOpen(false);
      resetAuthModalStates();
      addAuditLog(`Google customer ${updatedProfile.name} completed profile setup.`, "success");

      sendPremiumEmail(
        updatedProfile.email,
        "[Flavour Folds] Welcome! Your account is ready 🎉",
        `Welcome to Flavour Folds, ${updatedProfile.name}!`,
        `Hi ${updatedProfile.name},<br><br>Your Flavour Folds account is all set up. Start exploring our menu and place your first order today!<br><br>Use code <b style="color:#ea580c;">WELCOMEFOLD</b> for ₹10 off. 🍕`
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
    setTypedPreference("veg");
    setEmailChecked(false);
    setOtpRequested(false);
    setTypedOtpCode("");
    setSignInMethod("otp");
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthError("");
    setTypedEmail(""); setTypedPassword(""); setTypedName(""); setTypedPhone(""); setTypedDob("");
    setGoogleProfileStep(false); setGoogleNewUser(null);
  };

  const handleApplyPromo = () => {
    if (!promoCode.trim()) return;
    setAppliedPromo(promoCode.trim().toUpperCase());
    addAuditLog(`Applied promotion voucher: "${promoCode.toUpperCase()}"`, "info");
  };

  const handlePlaceOrder = async () => {
    const finalAddress = detectedLocationName;
    const isScheduled = orderMethod === "scheduled" ? `Scheduled for ${scheduledTime}` : undefined;
    const activeOrder = await checkout(finalAddress, selectedPayment, isScheduled, appliedPromo);
    
    if (activeOrder) {
      setIsCartOpen(false);
      setAppliedPromo("");
      setPromoCode("");
      setActiveTab("orders");
    }
  };

  const handleSaveAddr = () => {
    if (!newAddrLabel || !newAddrText) return;
    // Generate slight offset coordinates randomly for simulation values
    const offsetLat = 34.05 + (Math.random() - 0.5) * 0.01;
    const offsetLng = -118.24 + (Math.random() - 0.5) * 0.01;
    addSavedAddress(newAddrLabel, newAddrText, { lat: offsetLat, lng: offsetLng });
    setNewAddrLabel("");
    setNewAddrText("");
    setIsAddressModalOpen(false);
  };

  const handleSelectAddress = (addr: { label: string; address: string; coords: { lat: number; lng: number } }) => {
    setCustomerLocation(addr.coords);
    setDetectedLocationName(addr.address);
    addAuditLog(`Customer GPS location swapped to saved location: ${addr.label}`, "info");
  };

  // Auto-geolocate on load
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setCustomerLocation(coords);
          setDetectedLocationName(`Salt Lake (GPS Detected: ${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`);
        },
        () => {
          setCustomerLocation({ lat: 22.5726, lng: 88.3639 });
          setDetectedLocationName("Sector V, Salt Lake, Kolkata (IP Geolocated)");
        }
      );
    } else {
      setCustomerLocation({ lat: 22.5726, lng: 88.3639 });
      setDetectedLocationName("Sector V, Salt Lake, Kolkata (Simulated)");
    }
  }, []);

  const handleGeolocate = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setCustomerLocation(coords);
          setDetectedLocationName(`Salt Lake (GPS Refresh: ${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`);
          addAuditLog("Acquired browser geolocation. Saved securely in active session.", "success");
        },
        () => {
          setCustomerLocation({ lat: 22.5726, lng: 88.3639 });
          setDetectedLocationName("Gariahat, South Kolkata (GPS Backup)");
          addAuditLog("GPS denied or failed. Reverted to Simulated Kolkata Hub.", "warning");
        }
      );
    } else {
      setCustomerLocation({ lat: 22.5726, lng: 88.3639 });
      setDetectedLocationName("Bidhannagar Salt Lake, Kolkata");
      addAuditLog("Browser is missing Geolocation API. Simulation fallback successfully triggered.", "warning");
    }
  };

  // Cart pricing breakdown
  const cartSubtotal = cart.reduce((acc, curr) => acc + (curr.finalPrice * curr.quantity), 0);
  const deliveryFee = hasSubscribedMembership ? 0.00 : 3.99;
  const tax = cartSubtotal * 0.0825;
  const promoValue = appliedPromo === "WELCOMEFOLD" && cartSubtotal >= 15 ? 10 :
                     appliedPromo === "FOLD20" && cartSubtotal >= 30 ? cartSubtotal * 0.2 :
                     appliedPromo === "FREEDELIVERY" && cartSubtotal >= 20 ? 3.99 : 0;
  const cartTotal = Math.max(0, cartSubtotal + deliveryFee + tax - promoValue);

  // Filtered menu logic
  const filteredMenu = menuItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* 1. Customer Authentication Session Badge */}
      {customerUser ? (
        <div className="bg-slate-900 border border-slate-800 text-white px-5 py-3.5 rounded-3xl flex items-center justify-between text-xs animate-fade-in shadow-xs flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-450 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>Welcome back, <b className="text-amber-400">{customerUser.name}</b>! Securely authenticated ({customerUser.phone})</span>
          </div>
          <button
            onClick={() => {
              customerLogout();
              addAuditLog("Customer signed out cleanly, resetting token session.", "warning");
            }}
            className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg font-bold text-[10px] transition cursor-pointer"
          >
            Sign Out Account
          </button>
        </div>
      ) : (
        <div className="bg-amber-500/10 border border-amber-500/25 p-4 rounded-3xl flex items-center justify-between flex-wrap gap-3 animate-fade-in">
          <div className="space-y-0.5">
            <h4 className="text-xs font-extrabold text-amber-900">Sign Up / Login Required to order</h4>
            <p className="text-[11px] text-amber-700 leading-relaxed">Please authenticate with your email via SMTP OTP verification to add items to your cart or track live gourmet orders.</p>
          </div>
          <button
            onClick={() => {
              setAuthTab("signin");
              setIsAuthModalOpen(true);
            }}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer"
          >
            Sign In / Sign Up Securely
          </button>
        </div>
      )}

      {/* 2. Top Location Bar & Main Stats Indicator Banner */}
      <div className="bg-white/85 backdrop-blur-md border border-amber-100 rounded-[28px] p-4 md:p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-50 rounded-xl text-amber-600 border border-amber-100">
            <MapPin className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-mono">DELIVERY HUB LOCATOR</span>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-slate-800 line-clamp-1">{detectedLocationName}</h4>
              <button 
                onClick={() => setIsAddressModalOpen(true)}
                className="text-xs text-amber-600 hover:underline font-medium ml-1 shrink-0"
              >
                Change Code
              </button>
            </div>
          </div>
        </div>

        {/* Live system state details */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto md:justify-end">
          <button 
            onClick={handleGeolocate}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-150 hover:bg-slate-200 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 transition"
          >
            <Navigation className="w-3.5 h-3.5 text-amber-600" />
            <span>Use GPS Position</span>
          </button>

          {/* Quick Loyalty Card overview */}
          <div className="flex items-center gap-2 px-4 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-xl">
            <Gift className="w-4 h-4 text-amber-600" />
            <span className="text-xs text-amber-800 font-bold">{loyaltyPoints} Fold points</span>
          </div>

          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-2 px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart</span>
            {cart.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-bold border-2 border-white">
                {cart.reduce((a, c) => a + c.quantity, 0)}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Sub tabs: Menu, Active tracking, loyalty, support */}
      <div className="flex border-b border-slate-200 overflow-x-auto scroller-hide pb-px gap-1">
        <button
          onClick={() => setActiveTab("menu")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
            activeTab === "menu"
              ? "border-amber-500 text-amber-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Utensils className="w-4 h-4" />
          <span>Culinary Menu</span>
        </button>
        <button
          onClick={() => setActiveTab("orders")}
          className={`relative flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
            activeTab === "orders"
              ? "border-amber-500 text-amber-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Bike className="w-4 h-4" />
          <span>Real-time Tracking</span>
          {orders.some(o => o.status !== OrderStatus.DELIVERED && o.status !== OrderStatus.CANCELLED) && (
            <span className="w-2 h-2 rounded-full bg-red-500 leading-none"></span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("rewards")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
            activeTab === "rewards"
              ? "border-amber-500 text-amber-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Gift className="w-4 h-4" />
          <span>Rewards Program</span>
        </button>
        <button
          onClick={() => setActiveTab("support")}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
            activeTab === "support"
              ? "border-amber-500 text-amber-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Support & FAQs</span>
        </button>
        {customerUser && (
          <button
            onClick={() => setActiveTab("profile")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
              activeTab === "profile"
                ? "border-amber-500 text-amber-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <User className="w-4 h-4" />
            <span>Profile & Account</span>
          </button>
        )}
      </div>

      {/* VIEW: MENU */}
      {activeTab === "menu" && (
        <div className="space-y-6">
          {/* Header promo block */}
          <div className="relative overflow-hidden bg-gradient-to-r from-amber-600 to-orange-500 text-white rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="space-y-3 max-w-lg z-10">
              <div className="inline-flex items-center gap-1 bg-white/20 px-3 py-1 rounded-full text-xs font-bold text-amber-100">
                <Sparkles className="w-3.5 h-3.5" />
                <span>FLAVOUR EXCLUSIVES</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">Free Delivery & Double Reward Points Season!</h2>
              <p className="text-xs md:text-sm text-amber-50 text-balance">
                Unlock complimentary immediate shipping. Enjoy our flagship Wagyu cheeseburgers folded inside slow-rise fresh sourdough breads. Use coupon <code className="bg-slate-900/40 px-1.5 py-0.5 rounded font-mono font-bold text-white text-xs">WELCOMEFOLD</code> for $10 discount!
              </p>
              <div className="pt-2">
                <button 
                  onClick={() => { setPromoCode("WELCOMEFOLD"); setIsCartOpen(true); }}
                  className="px-5 py-2 bg-white text-amber-600 font-bold rounded-xl text-xs hover:bg-amber-50 transition shadow-sm"
                >
                  Apply Promo
                </button>
              </div>
            </div>
            {/* Geometric fold decorations */}
            <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-white/5 skew-x-12 transform origin-top pointer-events-none"></div>
            <div className="absolute -right-10 -bottom-10 w-44 h-44 bg-amber-400/20 rounded-full blur-2xl pointer-events-none"></div>
          </div>

          {/* Search & Categories line */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-slate-400 w-4.5 h-4.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search premium burgers, pizzas, nutritious salmon salads..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-medium"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 overflow-x-auto scroller-hide pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                    activeCategory === cat
                      ? "bg-amber-500 text-white shadow-sm"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* GRID OF PRODUCTS */}
          {filteredMenu.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-200 p-8">
              <AlertCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-700">No delicious options found</h3>
              <p className="text-xs text-slate-400 mt-1">Try modifying your query or category chips.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMenu.map((item) => (
                <div 
                  key={item.id} 
                  className="group bg-white border border-slate-100 rounded-2xl overflow-hidden hover:shadow-md transition duration-200 flex flex-col h-full"
                >
                  {/* Image and badges */}
                  <div className="relative h-44 overflow-hidden bg-slate-100">
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
                      {item.tags.map(tag => (
                        <span 
                          key={tag} 
                          className="bg-slate-900/80 backdrop-blur-sm text-white font-mono text-[9px] font-bold px-2 py-0.5 rounded-md upper"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="absolute bottom-2.5 right-2.5 bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-sm">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      <span className="text-xs font-semibold text-slate-700">{item.rating}</span>
                    </div>
                  </div>

                  {/* Body details */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1">
                      <div className="text-[10px] font-mono text-amber-600 font-bold uppercase tracking-wider">{item.category}</div>
                      <h4 className="text-sm font-bold text-slate-800 leading-snug">{item.name}</h4>
                      <p className="text-xs text-slate-400 line-clamp-2 h-8">{item.description}</p>
                    </div>

                    {/* Nutrition tags if available */}
                    {item.nutrition && (
                      <div className="grid grid-cols-4 gap-1 text-[9px] font-mono leading-none py-1.5 px-2 bg-slate-50 border border-slate-100 rounded-lg">
                        <div className="text-slate-500"><b className="text-slate-700 font-sans">{item.nutrition.calories}</b> Cal</div>
                        <div className="text-slate-500"><b className="text-slate-700 font-sans">{item.nutrition.protein}</b> Prt</div>
                        <div className="text-slate-500"><b className="text-slate-700 font-sans">{item.nutrition.fat}</b> Fat</div>
                        <div className="text-slate-500"><b className="text-slate-700 font-sans">{item.nutrition.carbs}</b> Crb</div>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                      <span className="text-sm font-extrabold text-slate-800">${item.price.toFixed(2)}</span>
                      <button
                        onClick={() => handleOpenCustomizer(item)}
                        className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1 hover:shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Customize & Order</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW: ORDERS & LIVE TRACKING */}
      {activeTab === "orders" && (
        <div className="space-y-6">
          {!customerUser ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-8 md:p-12 text-center max-w-md mx-auto space-y-4 shadow-sm animate-fade-in my-6">
              <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-red-600 rounded-2xl flex items-center justify-center text-white mx-auto shadow-md">
                <Bike className="w-8 h-8" />
              </div>
              <h3 className="text-base font-extrabold text-slate-800">Please Sign In to Track Orders</h3>
              <p className="text-xs text-slate-400">Authenticating gives you live, real-time Swiggy-like Map tracking and status updates, straight from our kitchen grills.</p>
              <button
                onClick={() => {
                  setAuthTab("signin");
                  setIsAuthModalOpen(true);
                }}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-855 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
              >
                Sign In / Sign Up Securely
              </button>
            </div>
          ) : (
            <>
              <h2 className="text-lg font-bold text-slate-800">Your Current Orders & Live Tracking</h2>
              
              {orders.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
              <Bike className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-600">No orders registered yet</h3>
              <p className="text-xs text-slate-400 mt-1">Visit our Culinary Menu to order delicious dishes!</p>
              <button 
                onClick={() => setActiveTab("menu")}
                className="mt-4 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition"
              >
                Go Menu
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => {
                const isCompleted = order.status === OrderStatus.DELIVERED;
                const progressPercentage = 
                  order.status === OrderStatus.PLACED ? 10 :
                  order.status === OrderStatus.CONFIRMED ? 30 :
                  order.status === OrderStatus.PREPARING ? 50 :
                  order.status === OrderStatus.READY ? 75 :
                  order.status === OrderStatus.PICKED_UP ? 90 : 100;

                // Simple geometry map simulation (custom SVG map visualization)
                const isPickedUpOrDelivered = order.status === OrderStatus.PICKED_UP || order.status === OrderStatus.DELIVERED;

                return (
                  <div key={order.id} className="bg-white border border-slate-200 rounded-3xl p-5 md:p-6 shadow-sm space-y-6">
                    {/* Header line */}
                    <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-extrabold text-slate-800">Order ID: {order.id}</h3>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono tracking-wide ${
                            order.status === OrderStatus.DELIVERED ? "bg-emerald-100 text-emerald-800" :
                            order.status === OrderStatus.CANCELLED ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                          }`}>
                            {order.status === OrderStatus.PREPARING ? "your order is getting packed" :
                             order.status === OrderStatus.PICKED_UP ? "your order is dispatched" :
                             order.status === OrderStatus.ARRIVED ? "your order is arrived" :
                             order.status === OrderStatus.DELIVERED ? "order delivered" : order.status.toLowerCase()}
                          </span>
                        </div>
                        <span className="text-xs text-slate-400">Placed: {order.orderTime} | Delivery method: {order.paymentMethod}</span>
                      </div>
                      
                      <div className="text-right">
                        <span className="text-xs text-slate-400">Grand Total</span>
                        <div className="text-base font-extrabold text-slate-800">${order.total.toFixed(2)}</div>
                      </div>
                    </div>

                    {/* Progress tracking line */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-xs text-slate-500 font-bold">
                        <span className={order.status === OrderStatus.PLACED ? "text-amber-500" : "text-emerald-500"}>Placed</span>
                        <span className={order.status === OrderStatus.PREPARING ? "text-amber-500" : order.status === OrderStatus.READY || order.status === OrderStatus.PICKED_UP || order.status === OrderStatus.DELIVERED ? "text-emerald-500" : ""}>In Kitchen</span>
                        <span className={order.status === OrderStatus.PICKED_UP ? "text-amber-500" : order.status === OrderStatus.DELIVERED ? "text-emerald-500" : ""}>On Wheels</span>
                        <span className={order.status === OrderStatus.DELIVERED ? "text-emerald-500" : ""}>Arrived</span>
                      </div>
                      
                      <div className="relative h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="absolute h-full bg-gradient-to-r from-amber-500 to-emerald-500 rounded-full transition-all duration-500"
                          style={{ width: `${progressPercentage}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* TWO-COLUMN GRID: Left (Details + Map), Right (Driver + Customer feedback) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      
                      {/* Left Side: Order Custom Items & Animated Map */}
                      <div className="lg:col-span-8 space-y-4">
                        {/* Selected items short items */}
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2.5">
                          <h4 className="text-xs text-slate-400 uppercase font-mono tracking-wider">Ordered Culinary selection</h4>
                          <div className="divide-y divide-slate-100">
                            {order.cartItems.map((cartItem) => (
                              <div key={cartItem.id} className="py-2 flex items-center justify-between text-xs">
                                <div>
                                  <span className="font-bold text-slate-700">{cartItem.quantity}x</span>{" "}
                                  <span className="font-semibold text-slate-800">{cartItem.menuItem.name}</span>
                                  {cartItem.selectedSize && <span className="text-[10px] text-slate-400 text-block block">Size: {cartItem.selectedSize.name}</span>}
                                  {cartItem.selectedExtras.length > 0 && (
                                    <span className="text-[10px] text-amber-600 block">Extras: {cartItem.selectedExtras.map(ex => ex.name).join(", ")}</span>
                                  )}
                                </div>
                                <span className="font-bold text-slate-700">${(cartItem.finalPrice * cartItem.quantity).toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Interactive Simulated GPS MAP */}
                        <div className="bg-neutral-850 text-white rounded-2xl overflow-hidden p-4 relative border border-neutral-700 h-64 shadow-inner flex flex-col justify-between">
                          <div className="absolute inset-0 bg-neutral-900 opacity-60"></div>
                          
                          {/* Simulated SVG GRID Gridlines MAP */}
                          <div className="absolute inset-0 z-0 opacity-10 flex flex-wrap pointer-events-none">
                            {Array.from({ length: 64 }).map((_, i) => (
                              <div key={i} className="border border-white w-10 md:w-14 h-10 md:h-14"></div>
                            ))}
                          </div>

                          {/* VECTOR PATH DRAWINGS */}
                          <svg className="absolute inset-0 w-full h-full pointer-events-none z-10 opacity-30">
                            <line x1="20%" y1="50%" x2="50%" y2="50%" stroke="#eab308" strokeWidth="4" strokeDasharray="6 4" />
                            <line x1="50%" y1="50%" x2="80%" y2="30%" stroke="#10b981" strokeWidth="4" strokeDasharray="6 4" />
                          </svg>

                          {/* Animated map markers overlay */}
                          <div className="absolute top-[50%] left-[20%] z-20 text-center pointer-events-none transform -translate-x-1/2 -translate-y-1/2">
                            <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center animate-pulse border border-amber-500">
                              <Utensils className="w-4 h-4 text-amber-500" />
                            </div>
                            <span className="text-[9px] font-mono text-slate-300 font-bold block bg-neutral-900/80 px-1 py-0.5 rounded mt-1">Kitchen</span>
                          </div>

                          {/* Customer Marker */}
                          <div className="absolute top-[30%] left-[80%] z-20 text-center pointer-events-none transform -translate-x-1/2 -translate-y-1/2">
                            <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500">
                              <MapPin className="w-4 h-4 text-emerald-500" />
                            </div>
                            <span className="text-[9px] font-mono text-slate-300 font-bold block bg-neutral-900/80 px-1 py-0.5 rounded mt-1">Home</span>
                          </div>

                          {/* Driver Marker (drifts according to simulator actions) */}
                          {order.driverId && (
                            <div 
                              className="absolute z-30 text-center transition-all duration-1000 ease-in-out transform -translate-x-1/2 -translate-y-1/2"
                              style={{
                                // Simple mapping using mathematical interpolation for the coordinate values
                                top: order.driverCoords?.lat 
                                  ? `${30 + ((34.0551 - order.driverCoords.lat) / (34.0551 - 34.0515)) * 20}%`
                                  : "50%",
                                left: order.driverCoords?.lng
                                  ? `${80 - ((order.driverCoords.lng - (-118.2415)) / ((-118.2442) - (-118.2415))) * 60}%`
                                  : "50%"
                              }}
                            >
                              <div className="w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center shadow-lg border-2 border-white animate-bounce">
                                <Bike className="w-5 h-5 text-neutral-900" />
                              </div>
                              <span className="text-[9px] font-mono text-slate-800 font-bold block bg-amber-400 px-1.5 py-0.5 rounded mt-1 shadow-sm">
                                {order.driverName}
                              </span>
                            </div>
                          )}

                          {/* Map status controls */}
                          <div className="relative z-10 p-2 flex items-center justify-between w-full h-full flex-col">
                            <div className="self-start bg-neutral-900/80 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-neutral-700 text-xs font-mono font-bold">
                              🌍 VECTOR TRACKING ENGINES ACTIVE
                            </div>

                            {isPickedUpOrDelivered && !isCompleted && (
                              <div className="self-end bg-neutral-900/80 backdrop-blur-sm p-2 rounded-xl border border-neutral-700 flex flex-col gap-1.5 max-w-xs">
                                <span className="text-[10px] text-slate-300">Test Driver Coordinator Shift GPS Drift:</span>
                                <button
                                  onClick={() => simulateDriverDrift(order.id)}
                                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 font-bold text-slate-900 text-xs rounded-lg shadow-sm transition flex items-center justify-center gap-1"
                                >
                                  <Navigation className="w-3 h-3" />
                                  <span>Simulate GPS Step</span>
                                </button>
                              </div>
                            )}

                            {!isPickedUpOrDelivered && !isCompleted && (
                              <div className="self-end bg-rose-950/85 backdrop-blur-sm px-3 py-1.5 border border-rose-900 rounded-lg text-[10px] text-rose-300 font-bold">
                                ⏳ Waiting for Restaurant or Driver Dispatch...
                              </div>
                            )}

                            {isCompleted && (
                              <div className="self-center bg-emerald-950/90 backdrop-blur-sm px-4 py-2 border border-emerald-900 rounded-xl text-xs text-emerald-300 font-bold">
                                🎉 Culinary delivery completed successfully!
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right Side: Driver Profiles, Support Chats, Ratings */}
                      <div className="lg:col-span-4 space-y-4">
                        {order.driverId ? (
                          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-full bg-slate-200 overflow-hidden shrink-0 border border-slate-300">
                                <img
                                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150"
                                  alt="Courier Profile Thumbnail"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-slate-800">{order.driverName}</h4>
                                <span className="text-[10px] font-mono text-slate-400">Assigned Professional Courier</span>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div className="bg-white border rounded-lg p-2">
                                <span className="text-[10px] text-slate-400 block">Transit Vehicle</span>
                                <span className="font-semibold text-slate-700">Premium E-Bike 200W</span>
                              </div>
                              <div className="bg-white border rounded-lg p-2">
                                <span className="text-[10px] text-slate-400 block">Phone</span>
                                <span className="font-semibold text-slate-700">{order.driverPhone}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <a 
                                href={`tel:${order.driverPhone}`}
                                className="flex-1 py-1.5 bg-white hover:bg-slate-50 border rounded-lg text-center text-xs font-semibold text-slate-700 transition"
                              >
                                Call Courier
                              </a>
                              <button
                                onClick={() => {
                                  createNewTicket(`Courier Support: Order ${order.id}`, `Hello, I'd like to check details on item dispatch for Order ${order.id}.`);
                                  setActiveTab("support");
                                }}
                                className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 rounded-lg text-xs font-bold transition whitespace-nowrap"
                              >
                                Live Help
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-center">
                            <Clock className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                            <h4 className="text-xs font-bold text-slate-700">Dispatcher Assignment Pending</h4>
                            <p className="text-[10px] text-slate-400 mt-1">Our system is locating the nearest Flavour Folds courier partners.</p>
                          </div>
                        )}

                        {/* Customer feedback form if completed */}
                        {isCompleted && (
                          <div className="bg-amber-100/40 border border-amber-100 rounded-2xl p-4 space-y-3">
                            <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1">
                              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                              <span>Gourmet Delivery Rating Hub!</span>
                            </h4>

                            <div className="space-y-2 border-b border-amber-500/10 pb-3 mb-2 animate-fade-in">
                              <span className="text-[10px] font-bold text-slate-705 block text-left uppercase tracking-wider font-mono">🌟 Rate Individual Gourmet Dishes:</span>
                              <div className="space-y-2 text-xs text-slate-850">
                                {order.cartItems.map((cartItem, idx) => {
                                  const liveItem = menuItems.find(mi => mi.id === cartItem.menuItem.id);
                                  const currentRating = liveItem?.rating || 4.8;
                                  const currentVotes = 12; // static placeholder
                                  return (
                                    <div key={idx} className="bg-white border text-left rounded-xl p-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                      <div>
                                        <b className="font-extrabold text-slate-800 text-xs">{cartItem.menuItem.name}</b>
                                        <div className="flex items-center gap-1.5 text-[9px] text-slate-400 font-mono mt-0.5">
                                          <span>Live: <b className="text-amber-600 font-black">{currentRating.toFixed(1)}★</b></span>
                                          <span>({currentVotes} ratings)</span>
                                        </div>
                                      </div>
                                      
                                      <div className="flex gap-1">
                                        {[1, 2, 3, 4, 5].map((num) => (
                                          <button
                                            key={num}
                                            onClick={() => {
                                              rateMenuItem(cartItem.menuItem.id, num);
                                              addAuditLog(`Rated dish "${cartItem.menuItem.name}" ${num} stars live.`, "success");
                                            }}
                                            className="px-2 py-1 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-600 rounded text-[10px] font-black transition cursor-pointer"
                                          >
                                            {num}★
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                            
                            {order.satisfactionRating ? (
                              <div className="bg-white border border-amber-100 rounded-xl p-3 text-xs text-slate-600">
                                <span className="font-bold flex items-center gap-1 mb-1">
                                  Your score: {order.satisfactionRating}⭐
                                </span>
                                <p className="italic font-sans text-slate-500">"{order.satisfactionComment || "No written opinion provided."}"</p>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <span className="text-[10px] text-slate-600">Please express feedback on ingredients & courier dispatch speeds:</span>
                                <div className="grid grid-cols-5 gap-1">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                      key={star}
                                      onClick={() => setRatingInput(star)}
                                      className={`py-1 rounded-md text-xs font-bold transition ${
                                        ratingInput >= star 
                                          ? "bg-amber-500 text-white" 
                                          : "bg-white border text-slate-400"
                                      }`}
                                    >
                                      {star}★
                                    </button>
                                  ))}
                                </div>
                                <input
                                  type="text"
                                  value={commentInput}
                                  onChange={(e) => setCommentInput(e.target.value)}
                                  placeholder="Extra fresh salmon? Rapid delivery?..."
                                  className="w-full text-xs p-2 border bg-white rounded-lg focus:outline-none"
                                />
                                <button
                                  onClick={() => rateOrder(order.id, ratingInput, commentInput)}
                                  className="w-full py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg transition"
                                >
                                  Submit Review & Claims
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </>
          )}
        </div>
      )}

      {/* VIEW: REWARDS & MEMBERSHIP */}
      {activeTab === "rewards" && (
        <div className="w-full">
          {!customerUser ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-8 md:p-12 text-center max-w-md mx-auto space-y-4 shadow-sm animate-fade-in my-6">
              <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-red-650 rounded-2xl flex items-center justify-center text-white mx-auto shadow-md">
                <Gift className="w-8 h-8" />
              </div>
              <h3 className="text-base font-extrabold text-slate-800 font-sans">Loyalty & VIP Benefits</h3>
              <p className="text-xs text-slate-400 font-sans leading-relaxed">Join Flavour Folds Loyalty and unlock free shipping, premium size-ups, and special credit offers on each gourmet order.</p>
              <button
                onClick={() => {
                  setAuthTab("signin");
                  setIsAuthModalOpen(true);
                }}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
              >
                Sign In to access Wallet
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-6">
            <h3 className="text-lg font-bold text-slate-800">Your Loyalty wallet</h3>
            
            <div className="relative overflow-hidden bg-slate-900 rounded-2xl p-5 text-white flex flex-col justify-between h-40">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[9px] font-mono tracking-widest text-slate-400">FLAVOUR FOLD GOLD</div>
                  <h4 className="text-base font-bold">Snehasish Das</h4>
                </div>
                <div className="w-8 h-8 rounded-full bg-amber-400/20 border border-amber-400 flex items-center justify-center">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                </div>
              </div>

              <div>
                <span className="text-[10px] text-slate-300">Rewards loyalty points balance</span>
                <div className="text-3xl font-extrabold flex items-baseline gap-1.5">
                  <span>{loyaltyPoints}</span>
                  <span className="text-[10px] font-sans font-medium text-slate-400">PTS</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700">Claimable Perks Shop</h4>
              <div className="grid grid-cols-1 gap-2.5">
                <div className="bg-slate-50 border p-3 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-800 block">Free Volcano Lava Cake</span>
                    <span className="text-[10px] text-slate-400">Claims 300 Points</span>
                  </div>
                  <button 
                    disabled={loyaltyPoints < 300}
                    className="px-3 py-1 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-lg font-bold"
                  >
                    Claim
                  </button>
                </div>

                <div className="bg-slate-50 border p-3 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-800 block">25% off premium Family meals</span>
                    <span className="text-[10px] text-slate-400">Claims 500 Points</span>
                  </div>
                  <button 
                    disabled={loyaltyPoints < 500}
                    className="px-3 py-1 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-lg font-bold"
                  >
                    Claim
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* VIP Club Membership */}
            <div className={`rounded-3xl border p-6 flex flex-col justify-between space-y-4 ${
              hasSubscribedMembership ? "bg-emerald-50/50 border-emerald-100" : "bg-white border-slate-200"
            }`}>
              <div className="space-y-2">
                <span className="text-[10px] font-mono tracking-widest text-amber-600 font-bold">VIP MEMBERSHIP</span>
                <h3 className="text-base font-extrabold text-slate-800">Flavour Folds Unlimited Pass</h3>
                <p className="text-xs text-slate-500">
                  Join for unlimited free immediate shipping on orders exceeding $15. Receive double base points on every wagyu hamburger & artisan pizzas. 
                </p>
              </div>

              <div className="bg-slate-50 border p-3 rounded-xl flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-slate-800 block">Monthly Membership</span>
                  <span className="text-slate-400">$9.99/month (Waived in Developer Sandbox)</span>
                </div>
              </div>

              {hasSubscribedMembership ? (
                <div className="p-3 bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs font-bold justify-center">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span>Unlimited Pass Active! Free delivery applied.</span>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setHasSubscribedMembership(true);
                    addAuditLog("Subscribed to VIP Unlimited Pass. Delivery fees set to $0.00.", "success");
                  }}
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition shadow-sm"
                >
                  Join Pass Now ($0.00 Sandbox Trial)
                </button>
              )}
            </div>

            {/* Refer & Earn */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-800">Refer & Receive Perks</h3>
              <p className="text-xs text-slate-500">
                Share custom code and friends capture $10 vouchers while you gain 250 Loyalty points instantly on their completed transactions.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={referralCode}
                  className="bg-slate-50 border rounded-xl text-xs px-3 py-2 font-mono flex-1 font-bold text-center text-slate-700"
                />
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(referralCode);
                    addAuditLog("Referral code copied to clipboard.", "success");
                  }}
                  className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold rounded-xl"
                >
                  Copy
                </button>
              </div>
            </div>
          </div>
          </div>
          )}
        </div>
      )}

      {/* VIEW: SUPPORT & HELP CENTER */}
      {activeTab === "support" && (
        <div className="w-full">
          {!customerUser ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-8 md:p-12 text-center max-w-md mx-auto space-y-4 shadow-sm animate-fade-in my-6">
              <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-red-650 rounded-2xl flex items-center justify-center text-white mx-auto shadow-md">
                <MessageSquare className="w-8 h-8" />
              </div>
              <h3 className="text-base font-extrabold text-slate-800 font-sans">Active Chat Help Desk</h3>
              <p className="text-xs text-slate-400 font-sans leading-relaxed">Securely sign in to raise support tickets, chat in real-time with customer service advisors, and view outbox ticket emails via SMTP.</p>
              <button
                onClick={() => {
                  setAuthTab("signin");
                  setIsAuthModalOpen(true);
                }}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
              >
                Sign In to access Support
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4 bg-white rounded-3xl border p-5 space-y-5 h-fit">
            <h3 className="text-sm font-extrabold text-slate-800">FAQs & Help center</h3>
            
            <div className="space-y-4 text-xs">
              <details className="group border-b pb-2">
                <summary className="font-bold text-slate-700 cursor-pointer list-none flex justify-between items-center mb-1">
                  <span>How rapid is the standard delivery?</span>
                  <span className="text-amber-500">+</span>
                </summary>
                <p className="text-slate-500 leading-relaxed font-sans">
                  Typically meals reach doors within 30-40 minutes depending on preparing steps. If weather factors impede courier speeds, we automatically notify you.
                </p>
              </details>

              <details className="group border-b pb-2">
                <summary className="font-bold text-slate-700 cursor-pointer list-none flex justify-between items-center mb-1">
                  <span>What are the secure payment methods?</span>
                  <span className="text-amber-500">+</span>
                </summary>
                <p className="text-slate-500 leading-relaxed font-sans">
                  We integrate UPI deep-links, credit cards, wallets, net banking, or Cash On Delivery at option. High safety layers lock your data.
                </p>
              </details>

              <details className="group border-b pb-2">
                <summary className="font-bold text-slate-700 cursor-pointer list-none flex justify-between items-center mb-1">
                  <span>Refund policy on cold meals?</span>
                  <span className="text-amber-500">+</span>
                </summary>
                <p className="text-slate-500 leading-relaxed font-sans">
                  Write directly to our customer support simulator agent here inside the Live Help Desk tab. We process refund balances instantly.
                </p>
              </details>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <h4 className="text-xs font-bold text-slate-700 mb-1">Still confused? Create a Request</h4>
              <p className="text-[10px] text-slate-400 mb-3">Our simulated team handles resolving issues in real-time.</p>
              
              {!isOpeningTicket ? (
                <button
                  onClick={() => setIsOpeningTicket(true)}
                  className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg transition"
                >
                  Create Help Ticket
                </button>
              ) : (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="Short summary (e.g. Cold Salmon Bowl)"
                    className="w-full text-xs p-2 border bg-white rounded-lg focus:outline-none"
                  />
                  <textarea
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Describe context & order specifications..."
                    rows={2}
                    className="w-full text-xs p-2 border bg-white rounded-lg focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => setIsOpeningTicket(false)}
                      className="flex-1 py-1 bg-slate-200 text-slate-700 text-xs rounded-lg font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        if (ticketSubject && ticketMessage) {
                          createNewTicket(ticketSubject, ticketMessage);
                          setIsOpeningTicket(false);
                          setTicketSubject("");
                          setTicketMessage("");
                        }
                      }}
                      className="flex-1 py-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg"
                    >
                      Dispatch
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-8 bg-white border rounded-3xl p-5 flex flex-col justify-between h-[450px] shadow-sm">
            {activeSupportTicket ? (
              <div className="flex flex-col h-full justify-between">
                {/* Chat title banner */}
                <div className="border-b pb-3 mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Support Ticket: {activeSupportTicket.subject}</h3>
                    <span className="text-[10px] font-mono text-slate-400">ID: {activeSupportTicket.id} | Status: {activeSupportTicket.status}</span>
                  </div>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block animate-pulse"></span>
                </div>

                {/* Chat messages */}
                <div className="flex-1 overflow-y-auto space-y-3 p-2 bg-slate-50 rounded-2xl mb-3 border border-slate-100 max-h-[300px]">
                  {activeSupportTicket.chatHistory.map((msg, index) => {
                    const isUser = msg.sender === "USER";
                    return (
                      <div 
                        key={index} 
                        className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                      >
                        <div className={`max-w-[85%] text-xs rounded-2xl p-3 shadow-none ${
                          isUser 
                            ? "bg-amber-500 text-white rounded-tr-none" 
                            : "bg-white border text-slate-800 rounded-tl-none"
                        }`}>
                          <p className="font-sans leading-relaxed">{msg.text}</p>
                        </div>
                        <span className="text-[9px] font-mono text-slate-400 mt-1 px-1">
                          {msg.sender === "AI" ? "Assisted concierge" : msg.sender} • {msg.time}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Send action line */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={supportText}
                    onChange={(e) => setSupportText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && supportText) {
                        sendChatMessage(activeSupportTicket.id, "USER", supportText);
                        setSupportText("");
                      }
                    }}
                    placeholder="Speak to customer support agent assistant..."
                    className="flex-1 bg-slate-50 border rounded-xl text-xs px-3.5 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                  <button
                    onClick={() => {
                      if (supportText) {
                        sendChatMessage(activeSupportTicket.id, "USER", supportText);
                        setSupportText("");
                      }
                    }}
                    className="p-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm transition"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <MessageSquare className="w-12 h-12 text-slate-300 mb-3 animate-bounce" />
                <h3 className="text-sm font-bold text-slate-600">No active chats</h3>
                <p className="text-xs text-slate-400 max-w-xs mt-1">
                  Create a help ticket or click "Live Help" beside any of your active delivery orders to launch our live-chat simulation.
                </p>
                {supportTickets.length > 0 && (
                  <div className="mt-4 w-full max-w-xs space-y-2">
                    <span className="text-[10px] font-mono text-slate-400 block uppercase">Previous Sessions</span>
                    {supportTickets.map(tkt => (
                      <button
                        key={tkt.id}
                        onClick={() => createNewTicket(tkt.subject, "Reopening ticket discussion for assistance.")}
                        className="w-full text-left text-xs p-2 hover:bg-slate-50 border rounded-lg flex items-center justify-between"
                      >
                        <span className="font-semibold text-slate-700 truncate max-w-[150px]">{tkt.subject}</span>
                        <span className="text-[10px] font-mono text-slate-400">{tkt.id}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          </div>
          )}
        </div>
      )}

      {/* VIEW: PROFILE MANAGEMENT */}
      {activeTab === "profile" && (
        <div className="w-full max-w-md mx-auto bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-sm animate-fade-in my-6">
          <div className="text-center space-y-1">
            <h3 className="text-lg font-black text-slate-800">Your Profile Details</h3>
            <p className="text-xs text-slate-400">Update your details or delete your account status</p>
          </div>

          {!customerUser ? (
            <div className="text-center py-4 space-y-3">
              <p className="text-xs text-slate-400">Please sign in to view and edit profile details.</p>
              <button
                onClick={() => {
                  setAuthTab("signin");
                  setIsAuthModalOpen(true);
                }}
                className="px-6 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                Sign In
              </button>
            </div>
          ) : (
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

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Food Preference</label>
                <select
                  value={editPreference}
                  onChange={(e) => setEditPreference(e.target.value as "veg" | "non-veg")}
                  className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none font-bold text-slate-75"
                >
                  <option value="veg">Vegetarian (Veg)</option>
                  <option value="non-veg">Non-Vegetarian (Non-Veg)</option>
                </select>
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
                  const res = await updateProfileDetails("customer", editName, editPhone, editDob, editPreference);
                  if (res.success) {
                    setProfileMsg("Profile updated successfully!");
                  } else {
                    setProfileError(res.message || "Failed to update profile details.");
                  }
                }}
                className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white font-extrabold rounded-xl transition shadow-sm cursor-pointer"
              >
                Save Profile Updates
              </button>

              <div className="border-t pt-4 mt-4 space-y-3">
                <span className="font-bold text-red-600 block text-xs">Danger Zone</span>
                <p className="text-[10px] text-slate-400">Deleting your account is permanent and wipes all profile and loyalty data from our systems. You will need to sign up again to order.</p>
                <button
                  onClick={async () => {
                    if (window.confirm("Are you absolutely sure you want to delete your account? This action is permanent and cannot be undone.")) {
                      const res = await deleteAccount("customer");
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
          )}
        </div>
      )}

      {/* MODAL: ADDRESS SELECTOR / CREATOR */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-55 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">Select & Manage Addresses</h3>
              <button onClick={() => setIsAddressModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Saved Places</span>
              <div className="grid grid-cols-1 gap-2">
                {savedAddresses.map((addr, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      handleSelectAddress(addr);
                      setIsAddressModalOpen(false);
                    }}
                    className="text-left py-2.5 px-3 border border-slate-100 hover:border-amber-300 hover:bg-amber-50/20 rounded-xl transition flex items-center justify-between text-xs group"
                  >
                    <div>
                      <span className="font-bold text-slate-700 block">{addr.label}</span>
                      <span className="text-[11px] text-slate-400 line-clamp-1">{addr.address}</span>
                    </div>
                    <Check className="w-4 h-4 text-emerald-500 opacity-0 group-hover:opacity-100 transition" />
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t pt-3 space-y-3">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Register New Delivery Address</span>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Label (e.g. Girlfriend's Cabin, Gym Locker)"
                  value={newAddrLabel}
                  onChange={(e) => setNewAddrLabel(e.target.value)}
                  className="w-full text-xs p-2 border bg-slate-50 focus:bg-white focus:outline-none rounded-lg"
                />
                <input
                  type="text"
                  placeholder="Complete Address coordinates details"
                  value={newAddrText}
                  onChange={(e) => setNewAddrText(e.target.value)}
                  className="w-full text-xs p-2 border bg-slate-50 focus:bg-white focus:outline-none rounded-lg"
                />
                <button
                  onClick={handleSaveAddr}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition"
                >
                  Save Address
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CUSTOMIZATION OPTIONS */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono text-amber-600 font-bold uppercase">{selectedItem.category}</span>
                <h3 className="text-base font-extrabold text-slate-800">{selectedItem.name}</h3>
              </div>
              <button 
                onClick={() => setSelectedItem(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customizer options details */}
            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
              <img 
                src={selectedItem.image} 
                alt={selectedItem.name}
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover rounded-2xl"
              />

              <p className="text-xs text-slate-500 leading-relaxed">{selectedItem.description}</p>

              {/* sizes if present */}
              {selectedItem.customizations?.sizes && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 block">Choose Option size</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {selectedItem.customizations.sizes.map((size) => (
                      <button
                        key={size.name}
                        onClick={() => setCustomSize(size)}
                        className={`p-2 border rounded-xl text-xs flex justify-between items-center transition ${
                          customSize?.name === size.name 
                            ? "bg-amber-500/10 border-amber-500 font-bold text-amber-700" 
                            : "border-slate-200 hover:bg-slate-50 text-slate-600"
                        }`}
                      >
                        <span>{size.name}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {size.price > 0 ? `+$${size.price.toFixed(2)}` : "Included"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* extras if present */}
              {selectedItem.customizations?.extras && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 block">Select custom toppings extras</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedItem.customizations.extras.map((extra) => {
                      const isSelected = customExtras.some(e => e.name === extra.name);
                      return (
                        <button
                          key={extra.name}
                          onClick={() => toggleExtra(extra)}
                          className={`p-2 border rounded-xl text-xs flex justify-between items-center transition ${
                            isSelected 
                              ? "bg-slate-900 text-white border-slate-900 font-bold" 
                              : "border-slate-200 hover:bg-slate-50 text-slate-600"
                          }`}
                        >
                          <span>{extra.name}</span>
                          <span className="text-[10px] font-mono">+${extra.price.toFixed(2)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* special notes instructions */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700 block">Special Culinary request instructions</span>
                <input
                  type="text"
                  placeholder="Allergies, no onions, leave at the desk lobby..."
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border rounded-xl focus:outline-none focus:bg-white"
                />
              </div>
            </div>

            {/* Total calculation footer */}
            <div className="border-t pt-3 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400">Total Price Estimate</span>
                <div className="text-base font-extrabold text-slate-800">
                  ${(selectedItem.price + (customSize?.price || 0) + customExtras.reduce((a, c) => a + c.price, 0)).toFixed(2)}
                </div>
              </div>
              
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2 bg-slate-100 font-bold text-slate-700 hover:bg-slate-200 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={triggerAddToCart}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Order Bag</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER SLIDER: CART REVIEW */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity" onClick={() => setIsCartOpen(false)}></div>
          
          <div className="absolute inset-y-0 right-0 max-w-full flex pl-10 md:pl-16">
            <div className="w-screen max-w-md bg-white flex flex-col justify-between shadow-2xl h-full">
              
              {/* Cart Drawer Header */}
              <div className="px-5 py-4 border-b flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-amber-500" />
                  <h3 className="text-sm font-extrabold text-slate-800">Your Checkout Basket</h3>
                </div>
                <button onClick={() => setIsCartOpen(false)} className="p-1 hover:bg-slate-50 rounded-full">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              {/* Cart Drawer List */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3">
                    <ShoppingBag className="w-12 h-12 text-slate-300 animate-pulse" />
                    <h3 className="text-sm font-bold text-slate-600">Your basket is quite empty</h3>
                    <p className="text-xs text-slate-400 max-w-xs">Browse menu categories, customize dishes, and fill the order checkout basket right now!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {cart.map((cartItem) => (
                      <div key={cartItem.id} className="flex gap-3 border-b pb-3 items-start">
                        <img
                          src={cartItem.menuItem.image}
                          alt={cartItem.menuItem.name}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 object-cover rounded-xl shrink-0"
                        />
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between items-start">
                            <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{cartItem.menuItem.name}</h4>
                            <button 
                              onClick={() => removeFromCart(cartItem.id)}
                              className="text-xs text-red-500 hover:underline shrink-0 font-medium"
                            >
                              Remove
                            </button>
                          </div>
                          
                          <span className="text-[10px] text-slate-500 block">
                            Size: {cartItem.selectedSize?.name || "Standard Size"}
                          </span>
                          
                          {cartItem.selectedExtras.length > 0 && (
                            <span className="text-[10px] text-amber-600 block leading-tight">
                              Extras: {cartItem.selectedExtras.map(e => e.name).join(", ")}
                            </span>
                          )}

                          {cartItem.specialInstructions && (
                            <span className="text-[10px] text-indigo-500 block leading-tight italic">
                              "{cartItem.specialInstructions}"
                            </span>
                          )}

                          <div className="flex justify-between items-center pt-1">
                            <div className="flex items-center gap-1.5">
                              <button 
                                onClick={() => updateCartQuantity(cartItem.id, -1)}
                                className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-bold w-4 text-center">{cartItem.quantity}</span>
                              <button 
                                onClick={() => updateCartQuantity(cartItem.id, 1)}
                                className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="text-xs font-bold text-slate-700">${(cartItem.finalPrice * cartItem.quantity).toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Delivery settings slider */}
                    <div className="space-y-3 pt-3 border-t">
                      <span className="text-[10px] font-mono text-slate-400 uppercase">Scheduling Option</span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setOrderMethod("immediate")}
                          className={`py-2 px-3 border rounded-xl text-center text-xs font-bold transition flex items-center justify-center gap-1 ${
                            orderMethod === "immediate" 
                              ? "bg-amber-50 border-amber-500 text-amber-700" 
                              : "border-slate-200 text-slate-500 hover:bg-slate-50"
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Immediate Flow</span>
                        </button>
                        <button
                          onClick={() => setOrderMethod("scheduled")}
                          className={`py-2 px-3 border rounded-xl text-center text-xs font-bold transition flex items-center justify-center gap-1 ${
                            orderMethod === "scheduled" 
                              ? "bg-amber-50 border-amber-500 text-amber-700" 
                              : "border-slate-200 text-slate-500 hover:bg-slate-50"
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Schedule Order</span>
                        </button>
                      </div>

                      {orderMethod === "scheduled" && (
                        <input
                          type="time"
                          value={scheduledTime}
                          onChange={(e) => setScheduledTime(e.target.value)}
                          className="w-full text-xs p-2 border bg-slate-50 rounded-lg text-center"
                        />
                      )}
                    </div>

                    {/* Payment choices */}
                    <div className="space-y-2 pt-2">
                      <span className="text-[10px] font-mono text-slate-400 uppercase">Payment Method</span>
                      <select
                        value={selectedPayment}
                        onChange={(e) => setSelectedPayment(e.target.value)}
                        className="w-full text-xs p-2 border bg-slate-50 focus:bg-white rounded-lg"
                      >
                        <option>Credit / Debit Card</option>
                        <option>Google Pay / Apple Pay Wallet</option>
                        <option>UPI NetBanking Pay</option>
                        <option>Cash on Delivery</option>
                      </select>
                    </div>

                    {/* Vouchers and discounts coupons */}
                    <div className="space-y-2 pt-2">
                      <span className="text-[10px] font-mono text-slate-400 uppercase">Interactive Vouchers Coupons</span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Code:WELCOMEFOLD"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value)}
                          className="text-xs p-2.5 border bg-slate-50 rounded-xl flex-1 focus:outline-none focus:bg-white"
                        />
                        <button
                          onClick={handleApplyPromo}
                          className="px-3.5 bg-slate-900 border hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition"
                        >
                          Apply
                        </button>
                      </div>
                      
                      {/* Active helper code templates */}
                      <div className="flex gap-1 overflow-x-auto scroller-hide font-mono">
                        <button 
                          onClick={() => { setPromoCode("WELCOMEFOLD"); handleApplyPromo(); }}
                          className="px-2 py-0.5 bg-amber-50 border border-amber-200 text-[9px] text-amber-700 font-bold rounded"
                        >
                          WELCOMEFOLD (-$10)
                        </button>
                        <button 
                          onClick={() => { setPromoCode("FOLD20"); handleApplyPromo(); }}
                          className="px-2 py-0.5 bg-amber-50 border border-amber-200 text-[9px] text-amber-700 font-bold rounded"
                        >
                          FOLD20 (-20%)
                        </button>
                        <button 
                          onClick={() => { setPromoCode("FREEDELIVERY"); handleApplyPromo(); }}
                          className="px-2 py-0.5 bg-amber-50 border border-amber-200 text-[9px] text-amber-700 font-bold rounded"
                        >
                          FREE SHIPPING
                        </button>
                      </div>

                      {appliedPromo && (
                        <div className="p-2.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-[10px] font-bold flex items-center justify-between">
                          <span>Promo Applied: {appliedPromo}</span>
                          <button onClick={() => setAppliedPromo("")} className="text-red-500 font-bold hover:underline">Revoke</button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Checkout Calculation Footer */}
              {cart.length > 0 && (
                <div className="border-t p-5 space-y-4 bg-slate-50">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-500">
                      <span>Subtotal Selection</span>
                      <span>${cartSubtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 items-center">
                      <span className="flex items-center gap-1">
                        <span>Courier Packaging Fee</span>
                        {hasSubscribedMembership && <span className="bg-emerald-500/10 text-emerald-600 font-mono text-[8px] font-extrabold px-1 rounded">VIP WAIVED</span>}
                      </span>
                      <span className={hasSubscribedMembership ? "line-through text-slate-400" : ""}>$3.99</span>
                    </div>
                    {promoValue > 0 && (
                      <div className="flex justify-between text-amber-600 font-bold">
                        <span>Voucher Discount</span>
                        <span>-${promoValue.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-500">
                      <span>Sales Tax (8.25%)</span>
                      <span>${tax.toFixed(2)}</span>
                    </div>
                    <div className="border-t pt-2 mt-2 flex justify-between text-sm font-extrabold text-slate-800">
                      <span>Acreage Total Due</span>
                      <span>${cartTotal.toFixed(2)}</span>
                    </div>
                  </div>

                  <button
                    onClick={handlePlaceOrder}
                    className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition shadow-md flex items-center justify-center gap-1.5"
                  >
                    <span>Confirm Order & Pay</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AUTH MODAL */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[99999] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-100 w-full max-w-md rounded-[32px] p-8 shadow-2xl relative">
            {/* Close */}
            <button onClick={closeAuthModal} className="absolute top-5 right-5 p-2 hover:bg-slate-100 rounded-full text-slate-400 transition">
              <X className="w-5 h-5" />
            </button>

            {/* Google profile completion step */}
            {googleProfileStep && googleNewUser ? (
              <div className="space-y-5">
                <div className="text-center space-y-1">
                  <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Almost there!</span>
                  <h3 className="text-xl font-black text-slate-800">Complete Your Profile</h3>
                  <p className="text-xs text-slate-400">We just need a few more details for your account.</p>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border text-slate-600 text-center">
                    Signed in as <b className="text-slate-800">{googleNewUser.email}</b>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Phone Number</label>
                    <input type="tel" placeholder="+91 XXXXXXXXXX" value={googlePhone}
                      onChange={e => setGooglePhone(e.target.value)}
                      className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Date of Birth</label>
                    <input type="date" value={googleDob}
                      onChange={e => setGoogleDob(e.target.value)}
                      className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Food Preference</label>
                    <select value={googlePreference} onChange={e => setGooglePreference(e.target.value as "veg" | "non-veg")}
                      className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold">
                      <option value="veg">Vegetarian (Veg)</option>
                      <option value="non-veg">Non-Vegetarian (Non-Veg)</option>
                    </select>
                  </div>
                </div>

                {authError && <div className="p-3 bg-red-50 text-red-650 border border-red-100 rounded-xl text-xs text-center font-bold font-mono">{authError}</div>}

                <button onClick={handleCompleteGoogleProfile} disabled={authLoading}
                  className="w-full py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-extrabold rounded-xl transition shadow-sm text-sm cursor-pointer">
                  {authLoading ? "Saving..." : "Save & Continue →"}
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="text-center space-y-1">
                  <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Customer Portal</span>
                  <h3 className="text-2xl font-black text-slate-800 tracking-tight">Flavour Folds</h3>
                  <p className="text-xs text-slate-400">
                    {!emailChecked
                      ? "Enter your email to sign in or register"
                      : authTab === "signin"
                      ? "Sign in to your registered customer account"
                      : "Create your new customer account"}
                  </p>
                </div>

                {/* Progressive disclosure step 1: Check Email */}
                {!emailChecked ? (
                  <div className="space-y-4">
                    <div className="space-y-1 text-xs text-left">
                      <label className="font-bold text-slate-700 block">Email Address</label>
                      <input type="email" placeholder="you@example.com" value={typedEmail}
                        onChange={e => setTypedEmail(e.target.value)}
                        className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold" />
                    </div>

                    {authError && (
                      <div className="p-3 bg-red-50 text-red-650 border border-red-100 rounded-xl text-xs text-center font-bold font-mono">{authError}</div>
                    )}

                    <button onClick={handleEmailCheck} disabled={authLoading}
                      className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-extrabold rounded-xl transition shadow-sm text-xs cursor-pointer">
                      {authLoading ? "Checking account..." : "Continue"}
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
                  /* Step 2: Sign-in or Sign-up depending on checked result */
                  <div className="space-y-4 text-xs text-left">
                    <div className="p-3 bg-slate-50 border rounded-xl flex items-center justify-between">
                      <span className="text-slate-600 font-medium truncate">Email: <b className="text-slate-800 font-bold">{typedEmail}</b></span>
                      <button onClick={() => setEmailChecked(false)} className="text-[10px] text-amber-600 font-bold hover:underline shrink-0">Change</button>
                    </div>

                    {authTab === "signin" ? (
                      /* Sign In Flows (OTP or Password) */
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
                          /* OTP Flow */
                          <div className="space-y-4">
                            {!otpRequested ? (
                              <button onClick={handleSendOtp} disabled={authLoading}
                                className="w-full py-3 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-neutral-900 font-extrabold rounded-xl transition text-xs cursor-pointer shadow-xs">
                                {authLoading ? "Sending code..." : "Request Login OTP"}
                              </button>
                            ) : (
                              <div className="space-y-4">
                                <div className="p-3 bg-amber-50 text-amber-800 border border-amber-100 rounded-xl leading-relaxed text-center font-bold">
                                  🔑 Code sent! Check your inbox for the 4-digit code.
                                </div>
                                <div className="space-y-1">
                                  <label className="font-bold text-slate-700 block">Enter 4-Digit Code</label>
                                  <input type="text" maxLength={4} placeholder="e.g. 1954" value={typedOtpCode}
                                    onChange={e => setTypedOtpCode(e.target.value.replace(/\D/g, ""))}
                                    className="w-full p-3 bg-slate-50 border rounded-xl text-center font-mono font-bold text-lg tracking-widest focus:bg-white outline-none text-slate-750" />
                                </div>

                                <button onClick={handleVerifyOtp} disabled={authLoading}
                                  className="w-full py-3 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-neutral-900 font-extrabold rounded-xl transition text-xs cursor-pointer shadow-xs">
                                  {authLoading ? "Verifying..." : "Confirm Code & Log In"}
                                </button>
                                <button onClick={() => setOtpRequested(false)} className="w-full text-center text-[10px] text-slate-400 font-bold hover:underline">
                                  Resend Code
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          /* Password Flow */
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
                          <label className="font-bold text-slate-700 block">Phone Number</label>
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
                          <label className="font-bold text-slate-700 block">Food Preference</label>
                          <select value={typedPreference} onChange={e => setTypedPreference(e.target.value as "veg" | "non-veg")}
                            className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold">
                            <option value="veg">Vegetarian (Veg)</option>
                            <option value="non-veg">Non-Vegetarian (Non-Veg)</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="font-bold text-slate-700 block">Choose Password</label>
                          <input type="password" placeholder="Min. 6 characters" value={typedPassword}
                            onChange={e => setTypedPassword(e.target.value)}
                            className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none text-slate-700 font-bold" />
                        </div>

                        <button onClick={handleEmailSignUp} disabled={authLoading}
                          className="w-full mt-2 py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-extrabold rounded-xl transition shadow-xs text-xs cursor-pointer">
                          {authLoading ? "Registering..." : "Create Account & Sign Up"}
                        </button>
                      </div>
                    )}

                    {authError && (
                      <div className="p-3 bg-red-50 text-red-650 border border-red-100 rounded-xl text-xs text-center font-bold font-mono">{authError}</div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
