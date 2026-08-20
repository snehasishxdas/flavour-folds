/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { OrderStatus, Coupon, MenuItem } from "../types";
import { database, auth as fbAuth } from "../firebase";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { 
  BarChart, Layers, FileText, Gift, Settings, Activity, Users, Bike, 
  MapPin, CheckCircle2, DollarSign, Plus, X, Trash2, ArrowUpRight, 
  Percent, Terminal, ShieldAlert, ChefHat, Utensils, Star, ThumbsUp, Check,
  Database, Send, Mail, RefreshCw, Power
} from "lucide-react";

export const AdminPortal: React.FC = () => {
  const {
    orders,
    drivers,
    coupons,
    menuItems,
    setMenuItems,
    updateMenuItemPrice,
    publishMenuItem,
    publishCoupon,
    addAuditLog,
    supportTickets,
    auditLogs,
    updateOrderStatus,
    triggerSystemReset,
    savedAddresses,

    // Active ticket controls
    activeSupportTicket,
    setActiveSupportTicket,

    // Auth state managers
    isAdminAuthenticated,
    setIsAdminAuthenticated,
    adminLogout,
    adminAcceptCourier,
    sendSMTP,
    sendChatMessage,

    // Live Configurations & States
    mongoUri,
    setMongoUri,
    smtpHost,
    setSmtpHost,
    smtpPort,
    setSmtpPort,
    smtpSecure,
    setSmtpSecure,
    smtpUser,
    setSmtpUser,
    smtpPass,
    setSmtpPass,
    isMongoConnected,
    isSmtpVerified,
    testAndSaveMongoConnection,
    testAndSaveSmtpConnection,
    syncUsersFromMongo,
    dbUsers,
    smtpOutbox,
    clearSMTP
  } = useApp();

  // Selected administrative subtab switches
  const [adminTab, setAdminTab] = useState<"analytics" | "operations" | "marketing" | "audit" | "kitchen" | "menu" | "feedback" | "staff" | "support_help" | "integrations">("analytics");

  // Admin login credentials fields
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  // DBMS & SMTP connection form states
  const [tempMongoUri, setTempMongoUri] = useState(mongoUri);
  const [tempSmtpHost, setTempSmtpHost] = useState(smtpHost);
  const [tempSmtpPort, setTempSmtpPort] = useState(String(smtpPort));
  const [tempSmtpSecure, setTempSmtpSecure] = useState(smtpSecure);
  const [tempSmtpUser, setTempSmtpUser] = useState(smtpUser);
  const [tempSmtpPass, setTempSmtpPass] = useState(smtpPass);

  const [mongoLoading, setMongoLoading] = useState(false);
  const [smtpLoading, setSmtpLoading] = useState(false);
  
  const [mongoStatusMsg, setMongoStatusMsg] = useState("");
  const [smtpStatusMsg, setSmtpStatusMsg] = useState("");

  const [testMailRecipient, setTestMailRecipient] = useState("");
  const [testMailSubject, setTestMailSubject] = useState("Flavour Folds SMTP Live Test Service Link");
  const [testMailBody, setTestMailBody] = useState("Success! This confirms that your NodeMailer SMTP integration is fully aligned and delivering emails securely over live sockets.");
  const [testMailLoading, setTestMailLoading] = useState(false);
  const [testMailStatus, setTestMailStatus] = useState("");

  React.useEffect(() => {
    setTempMongoUri(mongoUri);
  }, [mongoUri]);

  React.useEffect(() => {
    setTempSmtpHost(smtpHost);
    setTempSmtpPort(String(smtpPort));
    setTempSmtpSecure(smtpSecure);
    setTempSmtpUser(smtpUser);
    setTempSmtpPass(smtpPass);
  }, [smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass]);

  // Kitchen operations state
  const [kitchenStaff, setKitchenStaff] = useState([
    { id: "staff-1", name: "Chef Marcus", role: "Head Pastry & Sourdough Baker", status: "Active in Kitchen" },
    { id: "staff-2", name: "Sous Chef Lily", role: "Grill & Flame Master", status: "Active in Kitchen" },
    { id: "staff-3", name: "Prep Hand David", role: "Vegetables & Bowls Carver", status: "On Break (Starts shortly)" }
  ]);

  // Culinary catalog add form states
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemDesc, setNewItemDesc] = useState("");
  const [newItemCat, setNewItemCat] = useState("Signature Burgers");
  const [newItemPreference, setNewItemPreference] = useState<"veg" | "non-veg">("veg");
  const [newItemPhoto, setNewItemPhoto] = useState("");

  const incomingOrders = orders.filter(o => o.status === OrderStatus.PLACED);
  const activeKitchenOrders = orders.filter(
    o => o.status === OrderStatus.CONFIRMED || o.status === OrderStatus.PREPARING
  );

  const handleAcceptOrder = (orderId: string) => {
    updateOrderStatus(orderId, OrderStatus.CONFIRMED);
    addAuditLog(`Kitchen accepted Order #${orderId}. Sent preparation confirmation notification to customer is ready.`, "info");
  };

  const handleStartPreparing = (orderId: string) => {
    updateOrderStatus(orderId, OrderStatus.PREPARING);
    addAuditLog(`Grill Master began searing burgers/sourdoughs for Order #${orderId}.`, "info");
  };

  const handleMarkReady = (orderId: string) => {
    updateOrderStatus(orderId, OrderStatus.READY);
    addAuditLog(`Kitchen completed assembling Order #${orderId}. Packed in organic container. Dispatcher notified!`, "success");
  };

  const handlePriceUpdate = (id: string, newPriceStr: string) => {
    const val = parseFloat(newPriceStr);
    if (!isNaN(val) && val > 0) {
      updateMenuItemPrice(id, val);
    }
  };

  const handleCreateMenuItem = () => {
    if (!newItemName || !newItemPrice) return;
    const priceVal = parseFloat(newItemPrice);
    if (isNaN(priceVal)) return;

    const fallbackImages: Record<string, string> = {
      "Signature Burgers": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400",
      "Gourmet Pizzas": "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=400",
      "Healthy Bowls": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400",
      "Family Meals": "https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&q=80&w=400",
      "Kids Menu": "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&q=80&w=400",
      "Desserts": "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&q=80&w=400"
    };

    const addedItem: MenuItem = {
      id: `custom-culinary-${Date.now()}`,
      name: newItemName.trim(),
      description: newItemDesc || "Fresh seasonal chef discovery prepared on demand with organic local ingredients.",
      category: newItemCat,
      price: priceVal,
      image: newItemPhoto.trim() || fallbackImages[newItemCat] || "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=400",
      rating: 5.0,
      tags: [newItemPreference === "veg" ? "Vegetarian" : "Non-Vegetarian", "Chef's Discovery", "New Input"]
    };

    publishMenuItem(addedItem)
      .then(() => {
        addAuditLog(`Merchant published a new culinary dish: "${newItemName}" at $${priceVal.toFixed(2)} [${newItemPreference.toUpperCase()}]`, "success");
      })
      .catch((e) => console.error("Failed to publish menu item:", e));

    setNewItemName("");
    setNewItemPrice("");
    setNewItemDesc("");
    setNewItemPhoto("");
    setNewItemPreference("veg");
    setIsAddingItem(false);
  };

  // New Coupon rules creation state
  const [isCreatingCoupon, setIsCreatingCoupon] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [discType, setDiscType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [discVal, setDiscVal] = useState("");
  const [minOrderVal, setMinOrderVal] = useState("");
  const [couponDesc, setCouponDesc] = useState("");

  const handleCreateCoupon = () => {
    if (!newCode || !discVal || !minOrderVal) return;
    const valueNum = parseFloat(discVal);
    const minNum = parseFloat(minOrderVal);
    if (isNaN(valueNum) || isNaN(minNum)) return;

    const newCoupon: Coupon = {
      code: newCode.toUpperCase().trim(),
      discountType: discType,
      value: valueNum,
      minOrder: minNum,
      description: couponDesc || `${discType === "PERCENT" ? `${valueNum}% Off` : `$${valueNum} Off`} on purchase over $${minNum}`
    };

    publishCoupon(newCoupon)
      .then(() => {
        addAuditLog(`Admin published new voucher code: ${newCoupon.code}`, "success");
      })
      .catch((e) => console.error("Failed to publish coupon:", e));

    setIsCreatingCoupon(false);
    setNewCode("");
    setDiscVal("");
    setMinOrderVal("");
    setCouponDesc("");
  };

  // Calculations for gross stats
  const totalVolume = orders.reduce((acc, curr) => acc + curr.total, 0);
  const totalCompletedOrders = orders.filter(o => o.status === OrderStatus.DELIVERED);
  const avgOrderVolume = totalCompletedOrders.length > 0 ? totalVolume / totalCompletedOrders.length : 0;
  
  // Custom SVG Bar Chart calculation rendering metrics
  // Group orders by products popularity counts
  const productSalesMap: { [key: string]: number } = {};
  orders.forEach(o => {
    o.cartItems.forEach(item => {
      productSalesMap[item.menuItem.name] = (productSalesMap[item.menuItem.name] || 0) + item.quantity;
    });
  });

  const popularProducts = Object.entries(productSalesMap)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a,b) => b.qty - a.qty)
    .slice(0, 4);

  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-[500px] flex items-center justify-center py-10 px-4">
        <div className="max-w-md w-full bg-white border border-slate-100 rounded-[32px] p-8 shadow-xl text-center space-y-6">
          <div className="flex flex-col items-center">
            {/* Curved orange-to-red gradient background container logo */}
            <div className="w-20 h-20 bg-gradient-to-br from-amber-500 via-orange-500 to-red-600 rounded-[24px] flex items-center justify-center shadow-lg relative">
              <svg viewBox="0 0 100 100" className="w-12 h-12 text-white fill-none stroke-white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 36 24 C 36 18, 44 20, 44 14" strokeWidth="4" />
                <path d="M 44 24 C 44 18, 52 20, 52 14" strokeWidth="4" />
                <path d="M 32 30 L 68 30 A 1 1 0 0 1 50 48 A 1 1 0 0 1 32 30 Z" fill="white" strokeWidth="2" />
                <path d="M 68 35 Q 75 42, 58 58 L 32 84" stroke="white" strokeWidth="6" />
                <ellipse cx="68" cy="40" rx="9" ry="12" fill="white" stroke="white" strokeWidth="2" transform="rotate(35 68 40)" />
                <path d="M 32 35 Q 25 42, 42 58 L 68 84" stroke="white" strokeWidth="6" />
                <path d="M 28 35 L 36 43 M 24 39 L 32 47 M 32 31 L 40 39" stroke="white" strokeWidth="4" />
              </svg>
            </div>
            <div className="mt-3 text-center">
              <span className="text-2xl font-black text-slate-800 tracking-tight">Flavour <span className="text-orange-600 font-extrabold">Folds</span></span>
              <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase block mt-0.5">ADMIN SECURITY OVERWATCH</span>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-800">Operational Sign-In Required</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Please authenticate with the kitchen central administrative credentials to proceed.
            </p>
          </div>

          <form onSubmit={async (e) => {
            e.preventDefault();
            const normalizedEmail = adminEmail.trim().toLowerCase();
            if ((normalizedEmail === "flavourfolds@gmail.com" || normalizedEmail === "flavorfolds@gmail.com") && adminPassword === "Flavour@Folds123") {
              try {
                try {
                  await signInWithEmailAndPassword(fbAuth, "flavourfolds@gmail.com", "Flavour@Folds123");
                } catch (authErr: any) {
                  if (authErr.code === "auth/user-not-found" || authErr.code === "auth/invalid-credential" || authErr.message.includes("not-found") || authErr.message.includes("credential")) {
                    await createUserWithEmailAndPassword(fbAuth, "flavourfolds@gmail.com", "Flavour@Folds123");
                  } else {
                    throw authErr;
                  }
                }
                setIsAdminAuthenticated(true);
                setLoginError("");
                addAuditLog("Administrator signed in securely via credentials.", "success");
              } catch (err: any) {
                setLoginError("Auth Error: " + err.message);
              }
            } else {
              setLoginError("Unauthorized credentials! Access denied.");
            }
          }} className="space-y-4 text-left text-xs text-slate-650">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Email Address</label>
              <input
                type="email"
                placeholder="flavourfolds@gmail.com"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none font-bold"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Password Key</label>
              <input
                type="password"
                placeholder="••••••••••••"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="w-full p-3 bg-slate-50 border rounded-xl focus:bg-white outline-none"
                required
              />
            </div>

            {loginError && (
              <div className="p-3 bg-red-50 text-red-650 rounded-xl text-center font-bold font-mono">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-extrabold rounded-xl transition shadow-md cursor-pointer text-center"
            >
              Authorize Terminal Access
            </button>
          </form>

          <div className="p-4 bg-slate-50 rounded-2xl text-[10px] text-slate-400 text-left space-y-1.5 border">
            <span className="font-bold text-slate-605 block">🔐 UNIT SECURITY CREDENTIALS:</span>
            <div className="font-mono">Email: <b className="text-amber-700">flavourfolds@gmail.com</b></div>
            <div className="font-mono">Password: <b className="text-red-700">Flavour@Folds123</b></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 select-none animate-fade-in">
      
      {/* Dynamic Terminal Top Guard Bar */}
      <div className="bg-slate-50 border border-slate-100 p-4 rounded-3xl flex items-center justify-between flex-wrap gap-4 mb-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-red-600 rounded-xl flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-6 h-6 text-white stroke-white fill-none" strokeWidth="8">
              <path d="M 32 30 L 68 30 A 1 1 0 0 1 50 48 A 1 1 0 0 1 32 30 Z" fill="white" strokeWidth="2" />
            </svg>
          </div>
          <div>
            <span className="text-[9px] text-amber-600 font-bold block leading-none font-mono">SECURE FLAVOUR FOLDS TERMINAL</span>
            <h2 className="text-base font-black text-slate-800 leading-tight">Kitchen Operations Command Center</h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">User: <b className="text-slate-700">flavourfolds@gmail.com</b></span>
          <button
            onClick={() => {
              adminLogout();
              addAuditLog("Admin manually logged out. Credentials cleared from active session storage.", "warning");
            }}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs rounded-lg transition border border-rose-100 cursor-pointer"
          >
            Sign Out Terminal
          </button>
        </div>
      </div>
      
      {/* Executive Quick Stats Ribbon Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="bg-slate-900 text-white p-5 rounded-3xl flex justify-between items-center shadow-sm">
          <div>
            <span className="text-[10px] font-mono text-slate-400 block uppercase">Realized volume (GMS)</span>
            <span className="text-2xl font-black text-amber-400">${totalVolume.toFixed(2)}</span>
            <span className="text-[9px] text-slate-400 block mt-1 font-mono">Gross Transaction Value</span>
          </div>
          <DollarSign className="w-8 h-8 text-white/10" />
        </div>

        <div className="bg-white border p-5 rounded-3xl flex justify-between items-center shadow-sm">
          <div>
            <span className="text-[10px] font-mono text-slate-400 block uppercase">TOTAL USER POOL ORDERS</span>
            <span className="text-2xl font-black text-slate-800">{orders.length} Placed</span>
            <span className="text-[9px] text-slate-400 block mt-1 font-mono">All sandbox transactions</span>
          </div>
          <Layers className="w-8 h-8 text-neutral-300" />
        </div>

        <div className="bg-white border p-5 rounded-3xl flex justify-between items-center shadow-sm">
          <div>
            <span className="text-[10px] font-mono text-slate-400 block uppercase">Acreage Average Basket Size</span>
            <span className="text-2xl font-black text-slate-800">${avgOrderVolume.toFixed(2)}</span>
            <span className="text-[9px] text-slate-400 block mt-1 font-mono">Completed items avg</span>
          </div>
          <ArrowUpRight className="w-8 h-8 text-neutral-300" />
        </div>

        <div className="bg-white border p-5 rounded-3xl flex justify-between items-center shadow-sm">
          <div>
            <span className="text-[10px] font-mono text-slate-400 block uppercase">COURIER FLOTILLA CAPACITIES</span>
            <span className="text-2xl font-black text-slate-800">{drivers.filter(d => d.status === "ONLINE" || d.status === "DELIVERING").length} Online</span>
            <span className="text-[9px] text-slate-400 block mt-1 font-mono">Active tracking satellites</span>
          </div>
          <Bike className="w-8 h-8 text-slate-300" />
        </div>

      </div>

      {/* Admin Horizontal Tabs selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white/60 border border-slate-100 p-3 rounded-2xl space-y-1.5 shadow-xs">
          <span className="text-[10px] font-mono tracking-wider text-slate-400 font-extrabold uppercase px-1">1. Ecosystem Management Hubs</span>
          <div className="bg-slate-50 p-1 rounded-xl flex gap-1 flex-wrap">
            <button
              onClick={() => setAdminTab("analytics")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 ${
                adminTab === "analytics" 
                  ? "bg-slate-900 text-white shadow-xs" 
                  : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-905"
              }`}
            >
              <BarChart className="w-3.5 h-3.5" />
              <span>Analytics</span>
            </button>

            <button
              onClick={() => setAdminTab("operations")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 ${
                adminTab === "operations" 
                  ? "bg-slate-900 text-white shadow-xs" 
                  : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-905"
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Control Panel</span>
            </button>

            <button
              onClick={() => setAdminTab("marketing")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 ${
                adminTab === "marketing" 
                  ? "bg-slate-900 text-white shadow-xs" 
                  : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-905"
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Marketing Rules</span>
            </button>

            <button
              onClick={() => setAdminTab("audit")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 ${
                adminTab === "audit" 
                  ? "bg-slate-900 text-white shadow-xs" 
                  : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-905"
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Audit Logs</span>
            </button>

            <button
              onClick={() => setAdminTab("integrations")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 ${
                adminTab === "integrations" 
                  ? "bg-indigo-600 text-white shadow-xs" 
                  : "text-slate-500 hover:bg-slate-300/50 hover:text-slate-905"
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>DBMS & SMTP</span>
            </button>
          </div>
        </div>

        <div className="bg-white/60 border border-slate-100 p-3 rounded-2xl space-y-1.5 shadow-xs">
          <span className="text-[10px] font-mono tracking-wider text-slate-400 font-extrabold uppercase px-1">2. Store Kitchen & Catalog Control</span>
          <div className="bg-slate-50 p-1 rounded-xl flex gap-1 flex-wrap">
            <button
              onClick={() => setAdminTab("kitchen")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 relative ${
                adminTab === "kitchen" 
                  ? "bg-amber-600 text-white shadow-xs" 
                  : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-905"
              }`}
            >
              <ChefHat className="w-3.5 h-3.5" />
              <span>Fulfillment Board</span>
              {incomingOrders.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white animate-bounce">
                  {incomingOrders.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setAdminTab("menu")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 ${
                adminTab === "menu" 
                  ? "bg-amber-600 text-white shadow-xs" 
                  : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-905"
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Catalog & Prices</span>
            </button>

            <button
              onClick={() => setAdminTab("feedback")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 ${
                adminTab === "feedback" 
                  ? "bg-amber-600 text-white shadow-xs" 
                  : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-905"
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Sourcing Reviews</span>
            </button>

            <button
              onClick={() => setAdminTab("staff")}
              className={`flex-1 min-w-[105px] py-2 px-3 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 ${
                adminTab === "staff" 
                  ? "bg-amber-600 text-white shadow-xs" 
                  : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-905"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Operators</span>
            </button>

            <button
              onClick={() => setAdminTab("support_help")}
              className={`flex-1 min-w-[105px] py-2 px-3 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 relative ${
                adminTab === "support_help" 
                  ? "bg-emerald-600 text-white shadow-xs" 
                  : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-905"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Help Tickets</span>
              {supportTickets.filter(t => t.status === "OPEN").length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white animate-pulse">
                  {supportTickets.filter(t => t.status === "OPEN").length}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ADMIN SUB-VIEW 1 : OPERATIONAL ANALYTICS */}
      {adminTab === "analytics" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Revenue distribution chart representation (Custom SVG) */}
          <div className="bg-white border rounded-3xl p-5 md:p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-slate-800">Dynamic hourly Sales Distribution</h3>
            
            <div className="h-44 w-full bg-slate-55 flex items-end justify-between border-b pb-1 font-mono text-[9px] gap-2 pt-4">
              <div className="flex flex-col items-center flex-1">
                <div className="w-full bg-amber-500/80 rounded-t h-12 flex items-center justify-center text-white text-[8px] font-bold">$45</div>
                <span className="text-slate-400 mt-1">11:00 AM</span>
              </div>
              <div className="flex flex-col items-center flex-1">
                <div className="w-full bg-amber-500/80 rounded-t h-28 flex items-center justify-center text-white text-[8px] font-bold">$125</div>
                <span className="text-slate-400 mt-1">01:00 PM</span>
              </div>
              <div className="flex flex-col items-center flex-1">
                <div className="w-full bg-indigo-500/80 rounded-t h-16 flex items-center justify-center text-white text-[8px] font-bold">$60</div>
                <span className="text-slate-400 mt-1">04:00 PM</span>
              </div>
              <div className="flex flex-col items-center flex-1">
                <div className="w-full bg-amber-500/80 rounded-t h-36 flex items-center justify-center text-white text-[8px] font-bold">$185</div>
                <span className="text-slate-400 mt-1">07:00 PM</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 text-center uppercase font-mono">Operational peak hours centered around midday & evening burgers rushes</p>
          </div>

          {/* Product popularity ranking */}
          <div className="bg-white border rounded-3xl p-5 md:p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-slate-800">Flagship Recipe Sold Counts</h3>
            
            {popularProducts.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-405">
                No telemetry counts. Execute checkouts in user portal to start tracking recipe metrics.
              </div>
            ) : (
              <div className="space-y-3">
                {popularProducts.map((item, idx) => (
                  <div key={idx} className="space-y-1.5 text-xs">
                    <div className="flex justify-between font-medium">
                      <span className="text-slate-700">{item.name}</span>
                      <span className="font-bold text-slate-900">{item.qty} portions</span>
                    </div>
                    {/* Simulated visual bar */}
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-amber-500 to-amber-600 rounded-full"
                        style={{ width: `${Math.min(100, (item.qty / 5) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADMIN SUB-VIEW 2: ECOSYSTEM CONTROL PANEL */}
      {adminTab === "operations" && (
        <div className="bg-white border rounded-3xl p-5 md:p-6 shadow-sm space-y-6">
          <div className="flex justify-between items-center border-b pb-4 flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">Ecosystem Order Operations Hub</h3>
              <p className="text-xs text-slate-400">Forces state transitions or processes instant refunds for any order transaction dynamically.</p>
            </div>

            <button
              onClick={() => {
                triggerSystemReset();
              }}
              className="px-3.5 py-1.5 bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              Reset Database Sandbox
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-slate-100">
              <thead>
                <tr className="text-[10px] text-slate-400 uppercase font-mono">
                  <th className="pb-3">Order ID</th>
                  <th className="pb-3">Customer Profile</th>
                  <th className="pb-3">Address destination</th>
                  <th className="pb-3">Payment Method</th>
                  <th className="pb-3">Fulfillment Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 font-sans">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      No active user transactions mapped to central console.
                    </td>
                  </tr>
                ) : (
                  orders.map(order => (
                    <tr key={order.id} className="hover:bg-slate-50/50">
                      <td className="py-3 font-bold text-slate-800">{order.id}</td>
                      <td className="py-3">
                        <span className="font-bold text-slate-700 block">{order.customerName}</span>
                        <span className="text-[10px] text-slate-400">{order.customerPhone}</span>
                      </td>
                      <td className="py-3 max-w-[150px] truncate">{order.address}</td>
                      <td className="py-3">
                        <span className="text-slate-655 font-semibold block">{order.paymentMethod}</span>
                        <span className="text-[10px] font-mono font-bold text-emerald-600">{order.paymentStatus}</span>
                      </td>
                      <td className="py-3">
                        <select
                          value={order.status}
                          onChange={(e) => {
                            updateOrderStatus(order.id, e.target.value as OrderStatus);
                          }}
                          className="bg-white border rounded p-1 text-[11px] font-bold text-slate-700 focus:outline-none"
                        >
                          <option value={OrderStatus.PLACED}>PLACED</option>
                          <option value={OrderStatus.CONFIRMED}>CONFIRMED</option>
                          <option value={OrderStatus.PREPARING}>PREPARING</option>
                          <option value={OrderStatus.READY}>READY</option>
                          <option value={OrderStatus.PICKED_UP}>PICKED UP</option>
                          <option value={OrderStatus.DELIVERED}>DELIVERED</option>
                          <option value={OrderStatus.CANCELLED}>CANCELLED</option>
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => {
                            updateOrderStatus(order.id, OrderStatus.CANCELLED);
                          }}
                          className="px-2.5 py-1 hover:bg-red-50 text-red-500 rounded font-bold"
                        >
                          Revoke / Refund
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADMIN SUB-VIEW 3: MARKETING RULES */}
      {adminTab === "marketing" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Coupon creation form */}
          <div className="lg:col-span-5 bg-white border rounded-3xl p-5 space-y-4 shadow-sm h-fit">
            <h3 className="text-sm font-extrabold text-slate-800">Add Discount Coupon Code</h3>
            
            <div className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono text-slate-400 font-bold">VOUCHER TEMPLATE CODE</label>
                <input
                  type="text"
                  placeholder="e.g. FOLDSPRING30"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full p-2.5 border bg-slate-50 focus:bg-white focus:outline-none rounded-xl font-mono font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-bold">Discount Type</label>
                  <select
                    value={discType}
                    onChange={(e) => setDiscType(e.target.value as "PERCENT" | "FIXED")}
                    className="w-full p-2 border bg-slate-50 rounded-lg text-slate-700"
                  >
                    <option value="PERCENT">Percentage %</option>
                    <option value="FIXED">Flat $ Amount</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-bold">Value amount</label>
                  <input
                    type="number"
                    placeholder="e.g. 15"
                    value={discVal}
                    onChange={(e) => setDiscVal(e.target.value)}
                    className="w-full p-2 border bg-slate-50 focus:bg-white focus:outline-none rounded-lg text-center"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono text-slate-400 font-bold">Minimum Order Requirement ($)</label>
                <input
                  type="number"
                  placeholder="e.g. 25"
                  value={minOrderVal}
                  onChange={(e) => setMinOrderVal(e.target.value)}
                  className="w-full p-2 border bg-slate-50 focus:bg-white focus:outline-none rounded-lg text-center font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono text-slate-400 font-bold">Display Banner Description</label>
                <input
                  type="text"
                  placeholder="e.g. Save $15 on family hamburger feasts!"
                  value={couponDesc}
                  onChange={(e) => setCouponDesc(e.target.value)}
                  className="w-full p-2.5 border bg-slate-50 focus:bg-white focus:outline-none rounded-xl"
                />
              </div>

              <button
                onClick={handleCreateCoupon}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs transition"
              >
                Register Promo Campaign
              </button>
            </div>
          </div>

          {/* List of active Campaigns */}
          <div className="lg:col-span-7 bg-white border rounded-3xl p-5 md:p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-slate-800">Active Live coupon campaigns</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {coupons.map((coupon) => (
                <div key={coupon.code} className="p-3.5 border rounded-2xl bg-slate-50/50 border-slate-100 flex items-start gap-2.5">
                  <div className="p-2 bg-amber-500/10 rounded-xl text-amber-600 shrink-0">
                    <Percent className="w-4 h-4" />
                  </div>
                  <div className="text-xs space-y-1">
                    <h4 className="font-extrabold text-slate-800 font-mono">{coupon.code}</h4>
                    <p className="text-[11px] text-slate-450 leading-snug">{coupon.description}</p>
                    <span className="text-[10px] font-mono text-slate-400 block pt-0.5">Min Order: ${coupon.minOrder}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ADMIN SUB-VIEW 4: AUDIT HISTORY LOGGER */}
      {adminTab === "audit" && (
        <div className="bg-slate-950 border border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm space-y-4 text-white">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <div className="flex items-center gap-1.5 ">
              <Terminal className="w-5 h-5 text-amber-500" />
              <h3 className="text-sm font-extrabold font-mono uppercase tracking-widest">Global Ecosystem Audit trail logs</h3>
            </div>
            
            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
              <span>DURABLE SECURITY LAYER ENFORCED</span>
            </div>
          </div>

          <div className="font-mono text-xs text-block divide-y divide-slate-900 max-h-80 overflow-y-auto pr-1">
            {auditLogs.length === 0 ? (
              <div className="py-8 text-center text-slate-500">
                Sandbox is currently quiet. Place bookings or change culinary catalog states to view live transactions log.
              </div>
            ) : (
              auditLogs.map((log) => {
                const color = 
                  log.type === "success" ? "text-emerald-400" :
                  log.type === "warning" ? "text-amber-400" :
                  log.type === "alert" ? "text-indigo-400" : "text-slate-300";
                
                return (
                  <div key={log.id} className="py-2.5 leading-snug font-mono text-[10px] flex gap-3">
                    <span className="text-slate-500 font-mono shrink-0 select-none">[{log.timestamp}]</span>
                    <span className={color}>{log.message}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ADMIN SUB-VIEW: EMAIL & SMTP CONFIGURATION */}
      {adminTab === "integrations" && (
        <div className="space-y-6 w-full animate-fade-in">

          {/* SMTP Status Banner */}
          <div className="bg-slate-900 rounded-3xl p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-neutral-800">
            <div className="space-y-1">
              <span className="text-[10px] font-mono tracking-widest text-amber-400 font-bold uppercase">Email Delivery System</span>
              <h3 className="text-lg font-black text-white">SMTP Configuration</h3>
              <p className="text-xs text-slate-400 max-w-lg leading-relaxed">
                All OTP codes, order confirmations, dispatch notifications, and delivery updates are sent via your configured Gmail SMTP account.
              </p>
            </div>
            {isSmtpVerified ? (
              <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl shrink-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-bold text-emerald-400 font-mono">SMTP CONNECTED</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/30 rounded-2xl shrink-0">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span className="text-xs font-bold text-amber-400 font-mono">CHECKING...</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* SMTP Settings */}
            <div className="bg-white border border-slate-100 rounded-3xl p-6 space-y-5 shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 bg-amber-500/10 text-amber-600 rounded-2xl flex items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-800">SMTP Server Settings</h4>
                  <p className="text-[10px] text-slate-400 font-mono">Gmail · Port 465 · SSL</p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Host</label>
                    <input
                      type="text"
                      value={tempSmtpHost}
                      onChange={(e) => setTempSmtpHost(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:border-amber-500 transition"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Port</label>
                    <input
                      type="number"
                      value={tempSmtpPort}
                      onChange={(e) => setTempSmtpPort(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:border-amber-500 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Sender Email</label>
                  <input
                    type="text"
                    value={tempSmtpUser}
                    onChange={(e) => setTempSmtpUser(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:border-amber-500 transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">App Password</label>
                  <input
                    type="password"
                    value={tempSmtpPass}
                    onChange={(e) => setTempSmtpPass(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:border-amber-500 transition"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    checked={tempSmtpSecure}
                    onChange={(e) => setTempSmtpSecure(e.target.checked)}
                    className="w-4 h-4 rounded accent-amber-500"
                    id="smtp-secure"
                  />
                  <label htmlFor="smtp-secure" className="font-bold text-slate-600">Use SSL/TLS (recommended)</label>
                </div>
              </div>

              {smtpStatusMsg && (
                <div className={`p-3 rounded-xl text-xs font-semibold ${isSmtpVerified ? "bg-emerald-50 text-emerald-800 border border-emerald-100" : "bg-red-50 text-red-700 border border-red-100"}`}>
                  {smtpStatusMsg}
                </div>
              )}

              <button
                onClick={async () => {
                  setSmtpLoading(true);
                  setSmtpStatusMsg("");
                  const res = await testAndSaveSmtpConnection(tempSmtpHost, Number(tempSmtpPort), tempSmtpSecure, tempSmtpUser, tempSmtpPass);
                  setSmtpLoading(false);
                  setSmtpStatusMsg(res.message);
                }}
                disabled={smtpLoading}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition"
              >
                {smtpLoading ? (
                  <><RefreshCw className="w-3.5 h-3.5 animate-spin" /><span>Verifying...</span></>
                ) : (
                  <><Power className="w-3.5 h-3.5" /><span>Test & Save SMTP</span></>
                )}
              </button>
            </div>

            {/* Send Test Email */}
            <div className="bg-white border border-slate-100 rounded-3xl p-6 space-y-5 shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 bg-indigo-500/10 text-indigo-600 rounded-2xl flex items-center justify-center">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-800">Send Test Email</h4>
                  <p className="text-[10px] text-slate-400 font-mono">Verify deliverability</p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Recipient Email</label>
                  <input
                    type="email"
                    placeholder="recipient@example.com"
                    value={testMailRecipient}
                    onChange={(e) => setTestMailRecipient(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Subject</label>
                  <input
                    type="text"
                    value={testMailSubject}
                    onChange={(e) => setTestMailSubject(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Message</label>
                  <textarea
                    rows={3}
                    value={testMailBody}
                    onChange={(e) => setTestMailBody(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 transition resize-none"
                  />
                </div>
              </div>

              {testMailStatus && (
                <div className="p-3 bg-indigo-50 text-indigo-800 rounded-xl text-xs font-mono border border-indigo-100">
                  {testMailStatus}
                </div>
              )}

              <button
                onClick={async () => {
                  if (!testMailRecipient.trim()) {
                    setTestMailStatus("Please enter a recipient email address.");
                    return;
                  }
                  setTestMailLoading(true);
                  setTestMailStatus("Sending...");
                  try {
                    const res = await fetch("/api/smtp/send", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ to: testMailRecipient.trim(), subject: testMailSubject, body: testMailBody })
                    });
                    const d = await res.json();
                    if (d.success) {
                      setTestMailStatus(`Delivered! Message ID: ${d.messageId}`);
                      addAuditLog(`Test email sent to ${testMailRecipient}`, "success");
                    } else {
                      setTestMailStatus(`Failed: ${d.message}`);
                    }
                  } catch (e: any) {
                    setTestMailStatus(`Error: ${e.message}`);
                  } finally {
                    setTestMailLoading(false);
                  }
                }}
                disabled={testMailLoading}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{testMailLoading ? "Sending..." : "Send Test Email"}</span>
              </button>
            </div>
          </div>

          {/* Email Dispatch Log */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 space-y-4 shadow-sm">
            <div className="flex justify-between items-center">
              <h4 className="text-sm font-extrabold text-slate-800">Email Dispatch Log</h4>
              <button onClick={clearSMTP} className="text-xs text-slate-400 hover:text-slate-600 font-semibold transition">
                Clear log
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left divide-y divide-slate-100">
                <thead className="text-[10px] text-slate-400 uppercase font-mono">
                  <tr>
                    <th className="pb-2 pr-4">Time</th>
                    <th className="pb-2 pr-4">Recipient</th>
                    <th className="pb-2 pr-4">Subject</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-sans">
                  {smtpOutbox.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400 italic text-xs">
                        No emails sent yet. Email activity from OTP, order confirmations, and dispatch notifications will appear here.
                      </td>
                    </tr>
                  ) : (
                    smtpOutbox.map((mail, index) => (
                      <tr key={mail.id || index} className="hover:bg-slate-50/50">
                        <td className="py-2.5 pr-4 text-slate-400 font-mono text-[10px]">{mail.timestamp}</td>
                        <td className="py-2.5 pr-4 font-semibold text-slate-700">{mail.to}</td>
                        <td className="py-2.5 pr-4 text-slate-500 truncate max-w-[200px]">{mail.subject}</td>
                        <td className="py-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            mail.status.includes("Failed") || mail.status.includes("Error")
                              ? "bg-red-50 text-red-700 border border-red-200"
                              : mail.status.includes("Delivered") || mail.status.includes("MsgId")
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}>
                            {mail.status.includes("Delivered") || mail.status.includes("MsgId") ? "Delivered" : mail.status.includes("Failed") ? "Failed" : "Sending..."}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN SUB-VIEW 5: KITCHEN FULFILLMENT BOARD */}
      {adminTab === "kitchen" && (
        <div className="space-y-6 lg:col-span-12 w-full">
          {/* Real-time Courier dispatch approvals */}
          {orders.some(o => o.courierRequested && !o.driverId) && (
            <div className="bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-transparent border border-orange-500/20 rounded-3xl p-5 space-y-3">
              <h4 className="text-xs font-black text-orange-800 uppercase tracking-tight flex items-center gap-1.5">
                <Bike className="w-4 h-4 text-orange-600 animate-bounce" />
                <span>Urgent: Incoming Courier Contract requests!</span>
              </h4>
              <p className="text-xs text-slate-500">
                Couriers are waiting at the curb. Approve their contract to assign them to coordinate the delivery.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-750">
                {orders.filter(o => o.courierRequested && !o.driverId).map(order => {
                  const courierName = drivers.find(d => d.id === order.courierOfferingId)?.name || "Partner";
                  return (
                    <div key={order.id} className="bg-white border p-3.5 rounded-2xl flex flex-col justify-between gap-3 shadow-xs animate-fade-in">
                      <div>
                        <div className="flex justify-between font-bold">
                          <span className="text-slate-800">Order ID: {order.id}</span>
                          <span className="text-orange-600">Offered by {courierName}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Dest: {order.address}</span>
                        <span className="text-[10px] text-indigo-650 font-mono font-bold block mt-1">Status: {order.status}</span>
                      </div>
                      
                      <button
                        onClick={() => {
                          adminAcceptCourier(order.id);
                          addAuditLog(`Admin approved Courier ${courierName} for Order #${order.id}.`, "success");
                        }}
                        className="w-full py-2 bg-orange-500 hover:bg-orange-650 text-slate-900 font-extrabold rounded-xl transition cursor-pointer text-center"
                      >
                        Accept Courier Assignment ✓
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Incoming New Orders Panel */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-5 space-y-4 shadow-sm h-fit">
            <h3 className="text-sm font-extrabold text-slate-800 flex items-center justify-between">
              <span>Incoming Pending Orders</span>
              <span className="bg-red-100 text-red-800 font-mono text-[10px] px-2 py-0.5 rounded-full font-bold">
                {incomingOrders.length} INBOX
              </span>
            </h3>

            {incomingOrders.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-200 text-center py-10 rounded-2xl text-slate-400 text-xs">
                <ChefHat className="w-8 h-8 text-slate-350 mx-auto mb-2" />
                <span>Waiting for fresh orders from users...</span>
              </div>
            ) : (
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
                {incomingOrders.map((order) => (
                  <div key={order.id} className="p-4 border rounded-2xl bg-amber-50/20 border-amber-500/20 space-y-3 shadow-xs">
                    <div className="flex justify-between items-baseline border-b pb-2">
                      <span className="text-xs font-bold text-slate-805">Order ID: {order.id}</span>
                      <span className="text-xs font-extrabold text-slate-700">${order.subtotal.toFixed(2)}</span>
                    </div>

                    <div className="text-xs space-y-1.5 font-sans">
                      {order.cartItems.map((c, i) => (
                        <div key={i} className="flex justify-between">
                          <span>
                            <strong className="text-slate-800">{c.quantity}x</strong> {c.menuItem.name} 
                            {c.selectedSize && <span className="text-[10px] text-slate-405 block ml-4">({c.selectedSize.name})</span>}
                            {c.selectedExtras.length > 0 && <span className="text-[10px] text-indigo-600 block ml-4">+Extras</span>}
                          </span>
                        </div>
                      ))}
                    </div>

                    {order.cartItems.some(c => c.specialInstructions) && (
                      <div className="p-2 bg-indigo-50 border border-indigo-100 rounded-lg text-[10px] text-indigo-700 italic">
                        "Notes: {order.cartItems.find(c => c.specialInstructions)?.specialInstructions}"
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleAcceptOrder(order.id)}
                        className="flex-1 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl"
                      >
                        Accept & Print docket
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Kitchen Grill Cooking Workspace */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-5 md:p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
              <span>Sizzling Grills & Assembly Tables</span>
              <span className="bg-amber-100 text-amber-800 font-mono text-[10px] px-2 py-0.5 rounded-full font-bold">
                {activeKitchenOrders.length} STEAKING
              </span>
            </h3>

            {activeKitchenOrders.length === 0 ? (
              <div className="text-center py-20 border border-dashed border-slate-200 rounded-2xl text-slate-400 text-xs">
                <ChefHat className="w-12 h-12 text-slate-350 mx-auto mb-3 animate-spin" />
                <span>Grill stoves are currently clear of active recipes.</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeKitchenOrders.map((order) => (
                  <div key={order.id} className="border rounded-2xl p-4 bg-slate-50 border-slate-200 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex justify-between items-baseline border-b pb-2">
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 leading-none">Order ID: {order.id}</h4>
                          <span className="text-[10px] text-slate-405">Owner: {order.customerName}</span>
                        </div>
                        <span className="bg-amber-500/10 text-amber-700 text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase">
                          {order.status}
                        </span>
                      </div>

                      <div className="text-xs space-y-1">
                        {order.cartItems.map((c, idx) => (
                          <div key={idx}>
                            • <b className="text-slate-700">{c.quantity}x</b> {c.menuItem.name}
                          </div>
                        ))}
                      </div>

                      {order.cartItems.some(c => c.specialInstructions) && (
                        <div className="p-2 bg-indigo-50 border border-indigo-100 rounded text-[9px] text-indigo-700 italic">
                          "Prep instructions: {order.cartItems.find(c => c.specialInstructions)?.specialInstructions}"
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t flex gap-2">
                      {order.status === OrderStatus.CONFIRMED ? (
                        <button
                          onClick={() => handleStartPreparing(order.id)}
                          className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] rounded-lg shadow-sm"
                        >
                          Send to Cooking grill
                        </button>
                      ) : (
                        <button
                          onClick={() => handleMarkReady(order.id)}
                          className="w-full py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[11px] rounded-lg shadow-md flex items-center justify-center gap-1"
                        >
                          <Check className="w-4 h-4" />
                          <span>Pack & Mark Ready</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
        </div>
      )}

      {/* ADMIN SUB-VIEW 6: CATALOG & PRICES */}
      {adminTab === "menu" && (
        <div className="bg-white border rounded-3xl p-5 md:p-6 space-y-6 shadow-sm">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Catering Catalog & Pricing Toggles</h3>
              <p className="text-xs text-slate-450">Increase values of ingredients or run temporary promotional discounts in sandbox settings.</p>
            </div>
            
            <button
              onClick={() => setIsAddingItem(!isAddingItem)}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-850 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Publish New Dish</span>
            </button>
          </div>

          {/* Create new dish section */}
          {isAddingItem && (
            <div className="p-5 bg-slate-50 border rounded-2xl space-y-4 max-w-xl">
              <h4 className="text-xs font-bold text-slate-705 uppercase">Publish Brand Discovery Recipe</h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input
                  type="text"
                  placeholder="Gourmet Sourdough Slices"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="p-2 border bg-white focus:outline-none rounded-lg"
                />
                <input
                  type="number"
                  placeholder="Price (e.g. 14.50)"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  className="p-2 border bg-white focus:outline-none rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <select
                  value={newItemCat}
                  onChange={(e) => setNewItemCat(e.target.value)}
                  className="p-2 border bg-white focus:outline-none rounded-lg text-slate-700"
                >
                  <option>Signature Burgers</option>
                  <option>Gourmet Pizzas</option>
                  <option>Healthy Bowls</option>
                  <option>Family Meals</option>
                  <option>Kids Menu</option>
                  <option>Desserts</option>
                </select>
                <select
                  value={newItemPreference}
                  onChange={(e) => setNewItemPreference(e.target.value as "veg" | "non-veg")}
                  className="p-2 border bg-white focus:outline-none rounded-lg text-slate-700 font-bold"
                >
                  <option value="veg">Vegetarian (Veg)</option>
                  <option value="non-veg">Non-Vegetarian (Non-veg)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 text-xs">
                <input
                  type="text"
                  placeholder="Food Photo Image URL (Unsplash or direct URL)"
                  value={newItemPhoto}
                  onChange={(e) => setNewItemPhoto(e.target.value)}
                  className="p-2 border bg-white focus:outline-none rounded-lg w-full"
                />
                <input
                  type="text"
                  placeholder="Ingredients and description details..."
                  value={newItemDesc}
                  onChange={(e) => setNewItemDesc(e.target.value)}
                  className="p-2 border bg-white focus:outline-none rounded-lg w-full"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setIsAddingItem(false)}
                  className="px-3.5 py-1.5 bg-slate-200 text-slate-700 rounded-lg text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateMenuItem}
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-lg"
                >
                  Confirm Upload
                </button>
              </div>
            </div>
          )}

          {/* List of active menu items with inline editing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {menuItems.map((item) => (
              <div key={item.id} className="p-3.5 border rounded-2xl flex gap-3 bg-slate-50/20 border-slate-100 hover:shadow-xs transition duration-150">
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-cover rounded-xl shrink-0"
                />
                
                <div className="flex-1 space-y-1.5 text-xs">
                  <div>
                    <h5 className="font-bold text-slate-800 leading-tight line-clamp-1">{item.name}</h5>
                    <span className="text-[10px] text-amber-600 uppercase font-bold font-mono">{item.category}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">Set Price:</span>
                    <div className="flex items-center">
                      <span className="text-slate-500 mr-0.5">$</span>
                      <input
                        type="number"
                        step="0.5"
                        value={item.price}
                        onChange={(e) => handlePriceUpdate(item.id, e.target.value)}
                        className="w-16 font-bold text-slate-700 border rounded px-1.5 py-0.5 bg-white text-center focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ADMIN SUB-VIEW 7: REVIEW STREAM SOURCING */}
      {adminTab === "feedback" && (
        <div className="bg-white border rounded-3xl p-5 md:p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-extrabold text-slate-800">Customer Satisfaction Stream & Feedback logs</h3>
          
          {orders.filter(o => o.satisfactionRating).length === 0 ? (
            <div className="bg-slate-50 text-center py-12 rounded-2xl text-xs text-slate-400">
              No written stars or comments published yet on this scenario run. Trigger a Customer checkout, set status to Delivered, and rate to populate this list!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orders
                .filter(o => o.satisfactionRating)
                .map((o) => (
                  <div key={o.id} className="p-4 border rounded-2xl bg-amber-50/10 border-amber-500/10 space-y-2">
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="text-xs font-bold text-slate-800">{o.customerName}</span>
                        <span className="text-[10px] text-slate-405 block font-mono">Order {o.id}</span>
                      </div>
                      
                      <div className="flex text-amber-500 font-bold shrink-0 text-xs">
                        {Array.from({ length: o.satisfactionRating || 5 }).map((_, i) => (
                          <span key={i}>★</span>
                        ))}
                      </div>
                    </div>

                    <p className="font-sans italic text-slate-600 text-xs py-1">"{o.satisfactionComment}"</p>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <ThumbsUp className="w-3.5 h-3.5 text-slate-400" />
                      <span>Thanked for feedback</span>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* ADMIN SUB-VIEW 8: KITCHEN STAFF OPERATORS */}
      {adminTab === "staff" && (
        <div className="bg-white border rounded-3xl p-5 md:p-6 space-y-4 shadow-sm">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-extrabold text-slate-800">Ecosystem Registered Profiles Directory</h3>
            <span className="text-xs text-slate-400">{dbUsers.length} Active System Accounts</span>
          </div>

          <div className="divide-y divide-slate-150 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b text-slate-400 font-mono text-[10px] uppercase">
                  <th className="py-2">Name</th>
                  <th className="py-2">Email</th>
                  <th className="py-2">Phone</th>
                  <th className="py-2">Role</th>
                  <th className="py-2">DOB</th>
                  <th className="py-2">Custom Preference / Wallet</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {dbUsers.map((user, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="py-3 font-bold text-slate-800">{user.name}</td>
                    <td className="py-3 font-mono">{user.email}</td>
                    <td className="py-3">{user.phone}</td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        user.role === "customer" ? "bg-amber-100 text-amber-800" : "bg-orange-100 text-orange-800"
                      }`}>
                        {user.role === "customer" ? "Customer" : "Delivery Partner"}
                      </span>
                    </td>
                    <td className="py-3">{user.dateOfBirth || "N/A"}</td>
                    <td className="py-3">
                      {user.role === "customer" ? (
                        <span className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                          user.foodPreference === "veg" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                        }`}>
                          {user.foodPreference === "veg" ? "VEG" : "NON-VEG"}
                        </span>
                      ) : (
                        <span className="font-mono text-emerald-600 font-bold">
                          Earned: ${(user.earnings || 0).toFixed(2)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADMIN SUB-VIEW 9: SUPPORT TICKET HELP DESK */}
      {adminTab === "support_help" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6">
          {/* Ticket lists column */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 space-y-4 shadow-sm h-fit">
            <h3 className="text-sm font-extrabold text-slate-800">Support Desk Question Tickets</h3>
            <p className="text-xs text-slate-400">Incoming user customer-care enquiries synced live via simulated SMTP & MongoDB.</p>
            
            <div className="space-y-2.5 max-h-[450px] overflow-y-auto pr-1">
              {supportTickets.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs border border-dashed rounded-2xl">
                  No support tickets raised yet.
                </div>
              ) : (
                supportTickets.map((t) => {
                  const lastMsg = t.chatHistory[t.chatHistory.length - 1];
                  const isOpen = t.status === "OPEN";
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setActiveSupportTicket(t);
                      }}
                      className={`w-full text-left p-3.5 border rounded-2xl transition flex flex-col gap-1 cursor-pointer ${
                        activeSupportTicket?.id === t.id
                          ? "bg-emerald-50/40 border-emerald-500 shadow-xs"
                          : "bg-slate-50 border-slate-100 hover:bg-slate-105"
                      }`}
                    >
                      <div className="flex justify-between items-center w-full">
                        <span className="font-mono text-[9px] font-bold text-slate-400">TICKET ITEM ID: {t.id}</span>
                        <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-full font-mono ${
                          isOpen ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-850"
                        }`}>
                          {t.status}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-slate-800 line-clamp-1">{t.subject}</span>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">Last: "{lastMsg?.text}"</p>
                      <div className="flex justify-between items-center text-[9px] text-slate-400 mt-2 font-mono">
                        <span>by {t.customerName || "Customer Sneh"}</span>
                        <span>{lastMsg?.time}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Ticket Active Chat Column */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col h-[520px] justify-between">
            {activeSupportTicket ? (
              <div className="flex flex-col h-full justify-between">
                {/* Chat header */}
                <div className="border-b pb-3 flex justify-between items-center">
                  <div>
                    <span className="text-[10px] text-emerald-600 font-mono font-bold block leading-none">ACTIVE WORKFLOW OVERVIEW</span>
                    <h3 className="text-sm font-extrabold text-slate-800 mt-0.5">{activeSupportTicket?.subject}</h3>
                  </div>

                  <span className="text-xs font-bold text-slate-400 font-mono">ID: {activeSupportTicket?.id}</span>
                </div>

                {/* Chat conversation body scroll */}
                <div className="flex-1 overflow-y-auto py-4 space-y-3.5 pr-1 max-h-[320px]">
                  {activeSupportTicket?.chatHistory.map((chat, idx) => {
                    const isSupport = chat.sender === "SUPPORT" || chat.sender === "BOT";
                    return (
                      <div key={idx} className={`flex flex-col gap-1 w-full text-xs font-sans animate-fade-in ${
                        isSupport ? "items-end" : "items-start"
                      }`}>
                        <div className={`p-3 rounded-2xl max-w-sm ${
                          isSupport 
                            ? "bg-slate-900 text-white rounded-tr-none" 
                            : "bg-slate-100 text-slate-800 rounded-tl-none"
                        }`}>
                          <p className="leading-relaxed">{chat.text}</p>
                        </div>
                        <span className="text-[9px] text-slate-405 font-mono px-1">{chat.time} via {chat.sender}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Reply controls */}
                <div className="border-t pt-3 space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      id="admin-reply-input"
                      placeholder="Type official support email response..."
                      className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:bg-white font-sans"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          const input = document.getElementById("admin-reply-input") as HTMLInputElement;
                          if (input && input.value.trim() && activeSupportTicket) {
                            const val = input.value.trim();
                            sendChatMessage(activeSupportTicket.id, "SUPPORT", val);
                            const customerUserEmail = "snehasishxofficial@gmail.com";
                            sendSMTP(
                              customerUserEmail,
                              `[Flavour Folds Desk] Reply to standard ticket #${activeSupportTicket.id}: ${activeSupportTicket.subject}`,
                              `Hi Snehasish,\n\nOur Flavour Folds customer support representative has published a response to your question ticket "${activeSupportTicket.subject}":\n\n💬 "${val}"\n\nWarm regards,\nFlavour Folds Support`
                            );
                            addAuditLog(`Dispatched support reply & simulated SMTP notification mail to customer index.`, "success");
                            input.value = "";
                          }
                        }
                      }}
                    />
                    <button
                      onClick={() => {
                        const input = document.getElementById("admin-reply-input") as HTMLInputElement;
                        if (input && input.value.trim() && activeSupportTicket) {
                          const val = input.value.trim();
                          sendChatMessage(activeSupportTicket.id, "SUPPORT", val);
                          const customerUserEmail = "snehasishxofficial@gmail.com";
                          sendSMTP(
                            customerUserEmail,
                            `[Flavour Folds Desk] Reply to standard ticket #${activeSupportTicket.id}: ${activeSupportTicket.subject}`,
                            `Hi Snehasish,\n\nOur Flavour Folds customer care team has resolved your ticket inquiry:\n\n💬 "${val}"\n\nSincerely,\nFlavour Folds Support`
                          );
                          addAuditLog(`Dispatched support reply & simulated SMTP notification mail to customer index.`, "success");
                          input.value = "";
                        }
                      }}
                      className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-650 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                    >
                      Send & Email (SMTP)
                    </button>
                  </div>
                  <span className="text-[10px] text-slate-400 block text-center font-mono">
                    Replying automatically delivers a secure email directly through simulated SMTP pipeline!
                  </span>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col justify-center items-center text-center text-slate-400 space-y-2.5">
                <FileText className="w-10 h-10 text-slate-300" />
                <h4 className="text-xs font-bold text-slate-650">Select Ticket to view</h4>
                <p className="text-[10px] text-slate-400 max-w-xs">Double click any customer ticket raised from customer board on the left to start live chatting and dispatching SMTP answers.</p>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
