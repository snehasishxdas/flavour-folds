/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from "react";
import { 
  Order, OrderStatus, MenuItem, CartItem, Driver, 
  SupportTicket, Coupon, UserPersona, Coordinate 
} from "../types";
import { 
  MOCK_MENU, MOCK_COUPONS, MOCK_DRIVERS, 
  CUSTOMER_DEFAULT_COORDS, RESTAURANT_COORDS 
} from "../data/mockData";
import { database, auth as fbAuth, googleProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, deleteUser } from "../firebase";
import { ref, onValue, set, update, get, remove } from "firebase/database";

interface AuditLog {
  id: string;
  timestamp: string;
  message: string;
  type: "info" | "success" | "warning" | "alert";
}

interface AppContextType {
  // Current Persona
  currentPersona: UserPersona;
  setCurrentPersona: (persona: UserPersona) => void;

  // Menu/Catalogue
  menuItems: MenuItem[];
  setMenuItems: React.Dispatch<React.SetStateAction<MenuItem[]>>;
  updateMenuItemPrice: (id: string, newPrice: number) => void;
  publishMenuItem: (item: MenuItem) => Promise<void>;

  // Global State lists
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  drivers: Driver[];
  setDrivers: React.Dispatch<React.SetStateAction<Driver[]>>;
  coupons: Coupon[];
  publishCoupon: (coupon: Coupon) => Promise<void>;
  supportTickets: SupportTicket[];
  setSupportTickets: React.Dispatch<React.SetStateAction<SupportTicket[]>>;
  auditLogs: AuditLog[];
  
  // App-level simulated fields
  loyaltyPoints: number;
  addLoyaltyPoints: (points: number) => void;
  referralCode: string;
  hasSubscribedMembership: boolean;
  setHasSubscribedMembership: (sub: boolean) => void;
  
  // Customer Cart
  cart: CartItem[];
  addToCart: (menuItem: MenuItem, size?: any, extras?: any[], instructions?: string) => void;
  removeFromCart: (cartItemId: string) => void;
  updateCartQuantity: (cartItemId: string, delta: number) => void;
  clearCart: () => void;
  checkout: (address: string, paymentMethod: string, scheduledTime?: string, couponCode?: string) => Promise<Order | null>;

  // Order Operations
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  assignDriverToOrder: (orderId: string, driverId: string) => void;
  rateOrder: (orderId: string, rating: number, comment: string) => void;
  addAuditLog: (message: string, type?: "info" | "success" | "warning" | "alert") => void;

  // Support
  activeSupportTicket: SupportTicket | null;
  setActiveSupportTicket: (ticket: SupportTicket | null) => void;
  createNewTicket: (subject: string, firstMessage: string) => void;
  sendChatMessage: (ticketId: string, sender: "USER" | "SUPPORT" | "AI", text: string) => void;

  // Map and Location State
  customerLocation: Coordinate;
  setCustomerLocation: (coords: Coordinate) => void;
  detectedLocationName: string;
  setDetectedLocationName: (name: string) => void;
  savedAddresses: { label: string; address: string; coords: Coordinate }[];
  addSavedAddress: (label: string, address: string, coords: Coordinate) => void;

  // Simulation Triggers
  simulateDriverDrift: (orderId: string) => void;
  triggerSystemReset: () => void;

  // AUTH STATE
  customerUser: any;
  setCustomerUser: (user: any) => void;
  driverUser: any;
  setDriverUser: (user: any) => void;
  isAdminAuthenticated: boolean;
  setIsAdminAuthenticated: (auth: boolean) => void;
  customerLogout: () => void;
  driverLogout: () => void;
  adminLogout: () => void;

  // SMTP Sender & Users Lists
  smtpOutbox: any[];
  sendPremiumEmail: (to: string, subject: string, title: string, bodyContent: string, actionText?: string, actionUrl?: string) => Promise<void>;
  sendSMTP: (to: string, subject: string, body: string) => void;
  clearSMTP: () => void;
  dbUsers: any[];
  setDbUsers: React.Dispatch<React.SetStateAction<any[]>>;
  checkEmailExists: (email: string, role: "customer" | "driver") => Promise<boolean>;
  sendAuthOtp: (email: string, role: "customer" | "driver") => Promise<{ success: boolean; message?: string }>;
  verifyAuthOtp: (email: string, otp: string, role: "customer" | "driver") => Promise<{ success: boolean; user?: any; message?: string }>;
  checkPasswordSignIn: (email: string, passwordEntered: string, role: "customer" | "driver") => Promise<{ success: boolean; user?: any; message?: string }>;
  registerCustomer: (name: string, email: string, phone: string, dob: string, preference: string, password: string) => Promise<{ success: boolean; user?: any; message?: string }>;
  registerDriver: (name: string, email: string, phone: string, dob: string, password: string) => Promise<{ success: boolean; user?: any; message?: string }>;
  googleSignInCustomer: () => Promise<{ success: boolean; user?: any; isNew?: boolean; message?: string }>;
  googleSignInDriver: () => Promise<{ success: boolean; user?: any; isNew?: boolean; message?: string }>;
  deleteAccount: (role: "customer" | "driver") => Promise<{ success: boolean; message?: string }>;
  updateProfileDetails: (role: "customer" | "driver", name: string, phone: string, dob: string, preference?: string) => Promise<{ success: boolean; message?: string }>;

  // Delivery dispatcher
  courierRequestJob: (orderId: string, driverId: string) => void;
  adminAcceptCourier: (orderId: string) => void;
  courierReachedKitchen: (orderId: string) => void;
  courierRequestPickupOtp: (orderId: string) => void;
  courierVerifyPickupOtp: (orderId: string, otp: string) => boolean;
  courierSubmitDeliveryOtp: (orderId: string, otp: string) => boolean;

  // Rating and Config States (disabled DB config but kept type adapters to avoid breaking code)
  mongoUri: string;
  setMongoUri: (uri: string) => void;
  smtpHost: string;
  setSmtpHost: (host: string) => void;
  smtpPort: number;
  setSmtpPort: (port: number) => void;
  smtpSecure: boolean;
  setSmtpSecure: (secure: boolean) => void;
  smtpUser: string;
  setSmtpUser: (user: string) => void;
  smtpPass: string;
  setSmtpPass: (pass: string) => void;
  isMongoConnected: boolean;
  isSmtpVerified: boolean;
  testAndSaveMongoConnection: (uri: string) => Promise<{ success: boolean; message: string }>;
  testAndSaveSmtpConnection: (host: string, port: number, secure: boolean, user: string, pass: string) => Promise<{ success: boolean; message: string }>;
  syncUsersFromMongo: () => Promise<void>;

  rateMenuItem: (itemId: string, rating: number) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Helper to encode emails to safe Firebase keys
const encodeEmailKey = (email: string) => {
  return email.toLowerCase().trim().replace(/\./g, ",");
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPersona, setCurrentPersona] = useState<UserPersona>(UserPersona.CUSTOMER);

  // Load user sessions from sessionStorage
  const [customerUser, setCustomerUserState] = useState<any>(() => {
    try {
      const saved = sessionStorage.getItem("FF_customerUser");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [driverUser, setDriverUserState] = useState<any>(() => {
    try {
      const saved = sessionStorage.getItem("FF_driverUser");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isAdminAuthenticated, setIsAdminAuthenticatedState] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem("FF_isAdminAuth") === "true";
    } catch {
      return false;
    }
  });

  const setCustomerUser = (user: any) => {
    setCustomerUserState(user);
    if (user) {
      sessionStorage.setItem("FF_customerUser", JSON.stringify(user));
    } else {
      sessionStorage.removeItem("FF_customerUser");
    }
  };

  const setDriverUser = (user: any) => {
    setDriverUserState(user);
    if (user) {
      sessionStorage.setItem("FF_driverUser", JSON.stringify(user));
    } else {
      sessionStorage.removeItem("FF_driverUser");
    }
  };

  const setIsAdminAuthenticated = (auth: boolean) => {
    setIsAdminAuthenticatedState(auth);
    if (auth) {
      sessionStorage.setItem("FF_isAdminAuth", "true");
    } else {
      sessionStorage.removeItem("FF_isAdminAuth");
    }
  };

  const customerLogout = () => {
    setCustomerUser(null);
    fbAuth.signOut();
    addAuditLog("Customer logged out. Firebase session closed.", "warning");
  };

  const driverLogout = () => {
    setDriverUser(null);
    fbAuth.signOut();
    addAuditLog("Delivery Partner logged out. Firebase session closed.", "warning");
  };

  const adminLogout = () => {
    setIsAdminAuthenticated(false);
    addAuditLog("Admin authorized token revoked. Logged out.", "warning");
  };

  // State arrays updated in real-time by Firebase RTB
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  
  const [dbUsers, setDbUsers] = useState<any[]>([]); // Unified directory for Admin listing

  // Legacy Configuration Placeholders (Adapt backend/components needs)
  const [mongoUri, setMongoUri] = useState("");
  const [smtpHost, setSmtpHost] = useState("smtp.gmail.com");
  const [smtpPort, setSmtpPort] = useState(465);
  const [smtpSecure, setSmtpSecure] = useState(true);
  const [smtpUser, setSmtpUser] = useState("flavourfolds@gmail.com");
  const [smtpPass, setSmtpPass] = useState("ybln puuo mdsf lyid");
  const [isMongoConnected] = useState(false);
  const [isSmtpVerified, setIsSmtpVerified] = useState(true);

  // Cart Local States
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loyaltyPoints, setLoyaltyPoints] = useState<number>(350);
  const [referralCode] = useState<string>("FOLD-SNEH-99");
  const [hasSubscribedMembership, setHasSubscribedMembership] = useState<boolean>(false);

  // Location Manager
  const [customerLocation, setCustomerLocation] = useState<Coordinate>(CUSTOMER_DEFAULT_COORDS);
  const [detectedLocationName, setDetectedLocationName] = useState<string>("742 Evergreen Terrace, Flavour Hills");
  const [savedAddresses, setSavedAddresses] = useState<{ label: string; address: string; coords: Coordinate }[]>([
    { label: "Home Base", address: "742 Evergreen Terrace, Flavour Hills", coords: CUSTOMER_DEFAULT_COORDS },
    { label: "Work Hub", address: "Tech Tower, Block C, 5th Floor", coords: { lat: 34.0535, lng: -118.2462 } }
  ]);

  const [activeSupportTicket, setActiveSupportTicket] = useState<SupportTicket | null>(null);

  // Audit Logs Helper
  const addAuditLog = (message: string, type: "info" | "success" | "warning" | "alert" = "info") => {
    const timestamp = new Date().toLocaleTimeString();
    setAuditLogs(prev => [
      { id: `log-${Date.now()}-${Math.random()}`, timestamp, message, type },
      ...prev.slice(0, 49)
    ]);
  };

  const addSavedAddress = (label: string, address: string, coords: Coordinate) => {
    setSavedAddresses(prev => [...prev, { label, address, coords }]);
    addAuditLog(`Added a new saved address: "${label}"`, "success");
  };

  // Seeding and Real-time syncing with Firebase Database
  useEffect(() => {
    addAuditLog("Flavour Folds Ecosystem central engine initialized with Firebase.", "success");

    // 1. Seed Menu Items
    const menuRef = ref(database, "menu");
    get(menuRef).then((snap) => {
      if (!snap.exists()) {
        const seedMenu: Record<string, MenuItem> = {};
        MOCK_MENU.forEach(item => { seedMenu[item.id] = item; });
        set(menuRef, seedMenu);
        addAuditLog("Seeded Firebase database with default menu catalogue.", "info");
      }
    });

    // 2. Seed Coupons
    const couponsRef = ref(database, "coupons");
    get(couponsRef).then((snap) => {
      if (!snap.exists()) {
        const seedCoupons: Record<string, Coupon> = {};
        MOCK_COUPONS.forEach(c => { seedCoupons[c.code] = c; });
        set(couponsRef, seedCoupons);
      }
    });

    // 3. Seed Drivers
    const driversRef = ref(database, "drivers");
    get(driversRef).then((snap) => {
      if (!snap.exists()) {
        const seedDrivers: Record<string, Driver> = {};
        MOCK_DRIVERS.forEach(d => { seedDrivers[d.id] = d; });
        set(driversRef, seedDrivers);
      }
    });

    // --- Firebase DB Subscribers ---
    const unsubMenu = onValue(menuRef, (snap) => {
      if (snap.exists()) {
        setMenuItems(Object.values(snap.val()));
      }
    });

    const unsubCoupons = onValue(couponsRef, (snap) => {
      if (snap.exists()) {
        setCoupons(Object.values(snap.val()));
      }
    });

    const unsubDrivers = onValue(driversRef, (snap) => {
      if (snap.exists()) {
        setDrivers(Object.values(snap.val()));
      }
    });

    const unsubOrders = onValue(ref(database, "orders"), (snap) => {
      if (snap.exists()) {
        const list: Order[] = Object.values(snap.val());
        list.sort((a, b) => b.id.localeCompare(a.id));
        setOrders(list);
      } else {
        setOrders([]);
      }
    });

    const unsubTickets = onValue(ref(database, "supportTickets"), (snap) => {
      if (snap.exists()) {
        setSupportTickets(Object.values(snap.val()));
      } else {
        setSupportTickets([]);
      }
    });

    // Sync Unified User Directory
    const unsubUsers = onValue(ref(database, "users"), (snap) => {
      const usersList: any[] = [];
      if (snap.exists()) {
        const data = snap.val();
        if (data.customers) {
          Object.values(data.customers).forEach((u: any) => {
            usersList.push({ ...u, role: "customer" });
          });
        }
        if (data.drivers) {
          Object.values(data.drivers).forEach((u: any) => {
            usersList.push({ ...u, role: "delivery_partner" });
          });
        }
      }
      setDbUsers(usersList);
    });

    // Check backend status
    fetch("/api/config/status")
      .then(res => res.json())
      .then(data => {
        if (data.smtpVerified) {
          setIsSmtpVerified(true);
          addAuditLog(`Ecosystem verified SMTP connection with ${data.smtpConfig?.user || "flavourfolds@gmail.com"} successfully.`, "success");
        }
        if (data.smtpConfig) {
          setSmtpHost(data.smtpConfig.host);
          setSmtpPort(data.smtpConfig.port);
          setSmtpSecure(data.smtpConfig.secure);
          setSmtpUser(data.smtpConfig.user);
          setSmtpPass(data.smtpConfig.pass);
        }
      })
      .catch(err => console.error("SMTP verification check failed:", err));

    return () => {
      unsubMenu();
      unsubCoupons();
      unsubDrivers();
      unsubOrders();
      unsubTickets();
      unsubUsers();
    };
  }, []);

  // SMTP Mail Service
  const [smtpOutbox, setSmtpOutbox] = useState<any[]>([]);

  const sendPremiumEmail = async (to: string, subject: string, title: string, bodyContent: string, actionText?: string, actionUrl?: string) => {
    const htmlContent = `
      <div style="font-family: 'Outfit', 'Inter', sans-serif; background-color: #f8fafc; padding: 40px 10px; margin: 0; min-height: 100%;">
        <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 28px; overflow: hidden; box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0;">
          <tr>
            <td style="background: linear-gradient(135deg, #f59e0b, #ea580c); padding: 45px 30px; text-align: center;">
              <span style="font-size: 32px; font-weight: 900; color: #ffffff; letter-spacing: -1px; text-shadow: 0 2px 4px rgba(0,0,0,0.1);">Flavour Folds</span>
              <div style="display: block; width: 140px; margin: 12px auto 0 auto; padding: 4px 10px; background-color: rgba(255,255,255,0.2); border-radius: 8px; font-size: 10px; font-weight: bold; color: #ffffff; text-transform: uppercase; letter-spacing: 1px; border: 1px solid rgba(255,255,255,0.25);">Artisan Delivery Hub</div>
            </td>
          </tr>
          <tr>
            <td style="padding: 40px 35px; color: #334155;">
              <h2 style="font-size: 20px; font-weight: 800; color: #0f172a; margin-top: 0; margin-bottom: 15px; letter-spacing: -0.5px;">${title}</h2>
              <div style="font-size: 15px; line-height: 1.7; color: #475569;">
                ${bodyContent}
              </div>
              ${actionText ? `
                <div style="text-align: center; margin-top: 35px; margin-bottom: 10px;">
                  <a href="${actionUrl || '#'}" style="background-color: #ea580c; color: #ffffff; padding: 14px 30px; text-decoration: none; border-radius: 16px; font-weight: bold; font-size: 14px; display: inline-block; box-shadow: 0 8px 20px -6px rgba(234, 88, 12, 0.5); transition: all 0.2s;">
                    ${actionText}
                  </a>
                </div>
              ` : ''}
            </td>
          </tr>
          <tr>
            <td style="background-color: #f1f5f9; padding: 30px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 12px; color: #64748b;">
              <p style="margin: 0; font-weight: bold;">Flavour Folds Restaurant & Dispatch Systems</p>
              <p style="margin: 6px 0 0 0;">Need help? Contact us at <a href="mailto:flavourfolds@gmail.com" style="color: #ea580c; text-decoration: none; font-weight: 600;">flavourfolds@gmail.com</a></p>
              <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #cbd5e1; font-size: 10px; color: #94a3b8;">
                You received this email because you registered or placed an order at Flavour Folds.
              </div>
            </td>
          </tr>
        </table>
      </div>
    `;

    const mailCode = `mail-${Date.now()}`;
    const newMail = {
      id: mailCode,
      to,
      subject,
      body: bodyContent.replace(/<[^>]*>/g, ""),
      timestamp: new Date().toLocaleTimeString(),
      status: "Transmitting via SMTP Gmail..."
    };
    setSmtpOutbox(prev => [newMail, ...prev]);

    try {
      const res = await fetch("/api/smtp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, subject, html: htmlContent })
      });
      const data = await res.json();
      if (data.success) {
        addAuditLog(`SMTP: Outbound mail delivered to ${to} (${subject}).`, "success");
        setSmtpOutbox(prev => prev.map(m => m.id === mailCode ? { ...m, status: `Delivered. MsgId: ${data.messageId}` } : m));
      } else {
        setSmtpOutbox(prev => prev.map(m => m.id === mailCode ? { ...m, status: `Failed: ${data.message}` } : m));
      }
    } catch (err: any) {
      setSmtpOutbox(prev => prev.map(m => m.id === mailCode ? { ...m, status: `Failed: ${err.message}` } : m));
    }
  };

  const sendSMTP = (to: string, subject: string, body: string) => {
    sendPremiumEmail(to, subject, "System Alert Notification", body);
  };

  const clearSMTP = () => setSmtpOutbox([]);

  // Firebase Realtime DB updates for administrative modifications
  const updateMenuItemPrice = (id: string, newPrice: number) => {
    update(ref(database, `menu/${id}`), { price: parseFloat(newPrice.toFixed(2)) })
      .then(() => addAuditLog(`Updated price of dish #${id} to $${newPrice} in Firebase.`, "warning"))
      .catch((e) => console.error("Firebase price update failed:", e));
  };

  const publishMenuItem = async (item: MenuItem) => {
    await set(ref(database, `menu/${item.id}`), item);
  };

  const publishCoupon = async (coupon: Coupon) => {
    await set(ref(database, `coupons/${coupon.code}`), coupon);
  };

  // Profile Registrations using Firebase Authentication and DB writes
  const checkEmailExists = async (email: string, role: "customer" | "driver"): Promise<boolean> => {
    const key = encodeEmailKey(email);
    const snap = await get(ref(database, `users/${role}s/${key}`));
    return snap.exists();
  };

  const sendAuthOtp = async (email: string, role: "customer" | "driver") => {
    const otp = String(Math.floor(1000 + Math.random() * 9000));
    const encodedEmail = encodeEmailKey(email);
    
    await set(ref(database, `otps/${role}/${encodedEmail}`), {
      otp,
      timestamp: Date.now()
    });

    const roleName = role === "customer" ? "Customer" : "Delivery Partner";
    const subject = `[Flavour Folds] Your ${roleName} Login Verification Code: ${otp}`;
    const title = `${roleName} Verification Code`;
    const bodyContent = `
      <p style="margin-top: 0; margin-bottom: 20px;">Hi there,</p>
      <p style="margin-bottom: 25px;">You requested a temporary verification code to sign into your <b>Flavour Folds</b> ${roleName} portal. Please enter the 4-digit code below to securely authenticate your session:</p>
      <div style="text-align: center; margin: 30px 0;">
        <span style="font-family: 'Courier New', Courier, monospace; font-size: 36px; font-weight: 900; color: #ea580c; letter-spacing: 6px; background-color: #fff7ed; border: 2px dashed #fdba74; padding: 14px 28px; border-radius: 20px; display: inline-block; box-shadow: 0 4px 10px rgba(234, 88, 12, 0.05);">${otp}</span>
      </div>
      <p style="margin-top: 25px; margin-bottom: 20px; font-size: 13px; color: #64748b;">This verification code is confidential and valid for 10 minutes. If you did not request this access code, you can safely ignore this email.</p>
      <p style="margin-bottom: 0;">Enjoy your day,<br><b>The Flavour Folds Team</b></p>
    `;

    await sendPremiumEmail(email, subject, title, bodyContent);
    addAuditLog(`Auth OTP ${otp} dispatched to ${email} successfully.`, "success");
    return { success: true };
  };

  const verifyAuthOtp = async (email: string, otp: string, role: "customer" | "driver") => {
    const encodedEmail = encodeEmailKey(email);
    const otpRef = ref(database, `otps/${role}/${encodedEmail}`);
    const snap = await get(otpRef);

    if (!snap.exists()) {
      return { success: false, message: "No verification code requested or session expired." };
    }

    const data = snap.val();
    if (Date.now() - data.timestamp > 600000) {
      await remove(otpRef);
      return { success: false, message: "Verification code expired. Please request a new one." };
    }

    if (data.otp !== otp) {
      return { success: false, message: "Invalid verification code. Please check your mail and try again." };
    }

    await remove(otpRef);

    const profileSnap = await get(ref(database, `users/${role}s/${encodedEmail}`));
    if (!profileSnap.exists()) {
      return { success: false, message: "Profile record not found in system directory." };
    }

    const userData = profileSnap.val();
    const authPassword = userData.password || `FFSecret_${encodedEmail}`;
    try {
      await signInWithEmailAndPassword(fbAuth, email, authPassword);
      if (role === "customer") {
        setCustomerUser(userData);
      } else {
        await update(ref(database, `drivers/${encodedEmail}`), { status: "ONLINE" });
        setDriverUser(userData);
      }
      addAuditLog(`${role === "customer" ? "Customer" : "Delivery Partner"} ${userData.name} signed in successfully via OTP.`, "success");
      return { success: true, user: userData };
    } catch (err: any) {
      if (err.code === "auth/user-not-found" || err.code === "auth/invalid-credential" || err.code === "auth/wrong-password") {
        try {
          await createUserWithEmailAndPassword(fbAuth, email, authPassword);
          if (role === "customer") {
            setCustomerUser(userData);
          } else {
            await update(ref(database, `drivers/${encodedEmail}`), { status: "ONLINE" });
            setDriverUser(userData);
          }
          addAuditLog(`${role === "customer" ? "Customer" : "Delivery Partner"} ${userData.name} signed in via OTP (Auth synced).`, "success");
          return { success: true, user: userData };
        } catch (createErr: any) {
          return { success: false, message: createErr.message };
        }
      }
      return { success: false, message: err.message };
    }
  };

  const checkPasswordSignIn = async (email: string, passwordEntered: string, role: "customer" | "driver") => {
    const encodedEmail = encodeEmailKey(email);
    const snap = await get(ref(database, `users/${role}s/${encodedEmail}`));

    if (!snap.exists()) {
      return { success: false, message: `No ${role} profile matches this email. Please sign up.` };
    }

    const userData = snap.val();
    if (userData.password && userData.password !== passwordEntered) {
      return { success: false, message: "Incorrect password. Please try again or log in with OTP." };
    }

    const authPassword = userData.password || `FFSecret_${encodedEmail}`;
    try {
      await signInWithEmailAndPassword(fbAuth, email, authPassword);
      if (role === "customer") {
        setCustomerUser(userData);
      } else {
        await update(ref(database, `drivers/${encodedEmail}`), { status: "ONLINE" });
        setDriverUser(userData);
      }
      addAuditLog(`${role === "customer" ? "Customer" : "Delivery partner"} ${userData.name} signed in via Password.`, "success");
      return { success: true, user: userData };
    } catch (err: any) {
      if (err.code === "auth/user-not-found" || err.code === "auth/invalid-credential") {
        try {
          await createUserWithEmailAndPassword(fbAuth, email, authPassword);
          if (role === "customer") {
            setCustomerUser(userData);
          } else {
            await update(ref(database, `drivers/${encodedEmail}`), { status: "ONLINE" });
            setDriverUser(userData);
          }
          return { success: true, user: userData };
        } catch (createErr: any) {
          return { success: false, message: createErr.message };
        }
      }
      return { success: false, message: err.message };
    }
  };

  const registerCustomer = async (name: string, email: string, phone: string, dob: string, preference: string, password: string) => {
    const key = encodeEmailKey(email);
    try {
      await createUserWithEmailAndPassword(fbAuth, email, password);
    } catch (authErr: any) {
      if (authErr.code !== "auth/email-already-in-use") {
        return { success: false, message: authErr.message };
      }
    }

    const customerProfile = {
      uid: key,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      dateOfBirth: dob,
      foodPreference: preference,
      joinedAt: new Date().toISOString(),
      password: password
    };

    // 2. Commit profile details to Firebase Realtime Database
    await set(ref(database, `users/customers/${key}`), customerProfile);
    return { success: true, user: customerProfile };
  };

  const registerDriver = async (name: string, email: string, phone: string, dob: string, password: string) => {
    const key = encodeEmailKey(email);
    try {
      await createUserWithEmailAndPassword(fbAuth, email, password);
    } catch (authErr: any) {
      if (authErr.code !== "auth/email-already-in-use") {
        return { success: false, message: authErr.message };
      }
    }

    const driverProfile = {
      uid: key,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      dateOfBirth: dob,
      joinedAt: new Date().toISOString(),
      status: "ONLINE",
      wallet: 0,
      earnings: 0,
      rating: 5.0,
      coords: RESTAURANT_COORDS,
      password: password
    };

    await set(ref(database, `users/drivers/${key}`), driverProfile);
    
    // Seed the driver in the active courier tracking collection as well
    await set(ref(database, `drivers/${key}`), {
      id: key,
      name: driverProfile.name,
      phone: driverProfile.phone,
      status: "ONLINE",
      wallet: 0,
      earnings: 0,
      rating: 5.0,
      coords: RESTAURANT_COORDS
    });

    return { success: true, user: driverProfile };
  };

  // Google Sign-In helpers — create or fetch profile from Firebase DB
  const googleSignInCustomer = async () => {
    try {
      const result = await signInWithPopup(fbAuth, googleProvider);
      const firebaseUser = result.user;
      const key = encodeEmailKey(firebaseUser.email || "");
      const snap = await get(ref(database, `users/customers/${key}`));

      if (snap.exists()) {
        // Existing user — load profile
        const userData = snap.val();
        addAuditLog(`Customer ${userData.name} signed in via Google.`, "success");
        return { success: true, user: userData, isNew: false };
      } else {
        // New Google user — profile needs to be completed
        const partialProfile = {
          uid: key,
          name: firebaseUser.displayName || "",
          email: (firebaseUser.email || "").toLowerCase(),
          phone: firebaseUser.phoneNumber || "",
          dateOfBirth: "",
          foodPreference: "veg",
          joinedAt: new Date().toISOString()
        };
        await set(ref(database, `users/customers/${key}`), partialProfile);
        addAuditLog(`New customer registered via Google: ${partialProfile.name}`, "success");
        return { success: true, user: partialProfile, isNew: true };
      }
    } catch (err: any) {
      return { success: false, message: err.message };
    }
  };

  const googleSignInDriver = async () => {
    try {
      const result = await signInWithPopup(fbAuth, googleProvider);
      const firebaseUser = result.user;
      const key = encodeEmailKey(firebaseUser.email || "");
      const snap = await get(ref(database, `users/drivers/${key}`));

      if (snap.exists()) {
        const userData = snap.val();
        await update(ref(database, `drivers/${key}`), { status: "ONLINE" });
        addAuditLog(`Delivery partner ${userData.name} signed in via Google.`, "success");
        return { success: true, user: userData, isNew: false };
      } else {
        const partialProfile = {
          uid: key,
          name: firebaseUser.displayName || "",
          email: (firebaseUser.email || "").toLowerCase(),
          phone: firebaseUser.phoneNumber || "",
          dateOfBirth: "",
          joinedAt: new Date().toISOString(),
          status: "ONLINE",
          wallet: 0,
          earnings: 0,
          rating: 5.0,
          coords: RESTAURANT_COORDS
        };
        await set(ref(database, `users/drivers/${key}`), partialProfile);
        await set(ref(database, `drivers/${key}`), {
          id: key,
          name: partialProfile.name,
          phone: partialProfile.phone,
          status: "ONLINE",
          wallet: 0,
          earnings: 0,
          rating: 5.0,
          coords: RESTAURANT_COORDS
        });
        addAuditLog(`New delivery partner registered via Google: ${partialProfile.name}`, "success");
        return { success: true, user: partialProfile, isNew: true };
      }
    } catch (err: any) {
      return { success: false, message: err.message };
    }
  };

  const deleteAccount = async (role: "customer" | "driver") => {
    const user = role === "customer" ? customerUser : driverUser;
    if (!user) return { success: false, message: "No active user logged in." };
    const key = encodeEmailKey(user.email);

    try {
      // Remove profile record from Database
      if (role === "customer") {
        await remove(ref(database, `users/customers/${key}`));
        setCustomerUser(null);
      } else {
        await remove(ref(database, `users/drivers/${key}`));
        await remove(ref(database, `drivers/${key}`));
        setDriverUser(null);
      }

      // Delete Firebase Auth User
      const currentUser = fbAuth.currentUser;
      if (currentUser && currentUser.email === user.email) {
        await deleteUser(currentUser);
      }

      addAuditLog(`Deleted ${role} account and user session data permanently.`, "warning");
      return { success: true };
    } catch (err: any) {
      addAuditLog(`Account delete failure: ${err.message}`, "alert");
      // Fallback: clear local session anyway
      if (role === "customer") setCustomerUser(null);
      else setDriverUser(null);
      return { success: false, message: err.message };
    }
  };

  const updateProfileDetails = async (role: "customer" | "driver", name: string, phone: string, dob: string, preference?: string) => {
    const user = role === "customer" ? customerUser : driverUser;
    if (!user) return { success: false, message: "No active session." };
    const key = encodeEmailKey(user.email);

    const updates: any = { name, phone, dateOfBirth: dob };
    if (role === "customer" && preference) {
      updates.foodPreference = preference;
    }

    try {
      if (role === "customer") {
        await update(ref(database, `users/customers/${key}`), updates);
        setCustomerUser({ ...customerUser, ...updates });
      } else {
        await update(ref(database, `users/drivers/${key}`), updates);
        await update(ref(database, `drivers/${key}`), { name, phone });
        setDriverUser({ ...driverUser, ...updates });
      }
      addAuditLog(`Successfully updated profile records for key [${key}]`, "success");
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err.message };
    }
  };

  // Cart operations
  const addToCart = (menuItem: MenuItem, size?: any, extras?: any[], instructions?: string) => {
    const sizeOption = size || (menuItem.customizations?.sizes ? menuItem.customizations.sizes[0] : undefined);
    const extrasOption = extras || [];
    const basePrice = menuItem.price;
    const sizePriceDiff = sizeOption ? sizeOption.price : 0;
    const extrasSum = extrasOption.reduce((acc, curr) => acc + curr.price, 0);
    const finalPrice = basePrice + sizePriceDiff + extrasSum;

    const cartItemId = `cart-item-${Date.now()}-${Math.random()}`;
    const newCartItem: CartItem = {
      id: cartItemId,
      menuItem,
      selectedSize: sizeOption,
      selectedExtras: extrasOption,
      specialInstructions: instructions || "",
      quantity: 1,
      finalPrice
    };

    setCart(prev => [...prev, newCartItem]);
    addAuditLog(`Added "${menuItem.name}" to cart.`, "success");
  };

  const removeFromCart = (cartItemId: string) => {
    setCart(prev => prev.filter(item => item.id !== cartItemId));
  };

  const updateCartQuantity = (cartItemId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === cartItemId) {
        return { ...item, quantity: Math.max(1, item.quantity + delta) };
      }
      return item;
    }));
  };

  const clearCart = () => setCart([]);
  const addLoyaltyPoints = (points: number) => setLoyaltyPoints(prev => prev + points);

  // Checkout (places order directly to Firebase)
  const checkout = async (address: string, paymentMethod: string, scheduledTime?: string, couponCode?: string) => {
    if (cart.length === 0 || !customerUser) return null;

    const subtotal = cart.reduce((acc, curr) => acc + (curr.finalPrice * curr.quantity), 0);
    const deliveryFee = hasSubscribedMembership ? 0 : 3.99;
    const tax = subtotal * 0.0825;
    
    let discount = 0;
    if (couponCode) {
      const discountObj = coupons.find(c => c.code.toUpperCase() === couponCode.toUpperCase());
      if (discountObj && subtotal >= discountObj.minOrder) {
        discount = discountObj.discountType === "PERCENT" ? subtotal * (discountObj.value / 100) : Math.min(subtotal, discountObj.value);
      }
    }

    const total = Math.max(0, subtotal + deliveryFee + tax - discount);
    const orderId = `FF-${1000 + orders.length + 1}`;
    const pointsAwarded = Math.floor(subtotal);

    const newOrder: Order = {
      id: orderId,
      customerName: customerUser.name,
      customerPhone: customerUser.phone,
      address,
      gpsCoordinates: customerLocation,
      cartItems: [...cart],
      subtotal: parseFloat(subtotal.toFixed(2)),
      deliveryFee: parseFloat(deliveryFee.toFixed(2)),
      tax: parseFloat(tax.toFixed(2)),
      discount: parseFloat(discount.toFixed(2)),
      total: parseFloat(total.toFixed(2)),
      status: OrderStatus.PLACED,
      paymentMethod,
      paymentStatus: paymentMethod === "Cash on Delivery" ? "PENDING" : "PAID",
      orderTime: new Date().toLocaleTimeString(),
      estimatedDeliveryTime: scheduledTime || new Date(Date.now() + 35 * 60000).toLocaleTimeString(),
      loyaltyPointsEarned: pointsAwarded,
      couponApplied: couponCode
    };

    // Store order in Firebase database
    await set(ref(database, `orders/${orderId}`), newOrder);
    setCart([]);
    addLoyaltyPoints(pointsAwarded);

    // Send order confirmation email to customer
    sendPremiumEmail(
      customerUser.email,
      `[Flavour Folds] Order Placed successfully - ${orderId}`,
      "Thank you for your order!",
      `Hi ${customerUser.name},<br><br>Your order <b>${orderId}</b> has been received and is currently sent to our kitchen team for preparation.<br><br><b>Total Cost:</b> $${total.toFixed(2)}<br><b>Payment Method:</b> ${paymentMethod}<br>📍 <b>Delivery Address:</b> ${address}`
    );

    addAuditLog(`Order ${orderId} placed successfully. Written to Firebase RTB.`, "success");
    return newOrder;
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    update(ref(database, `orders/${orderId}`), { status });
    addAuditLog(`Order ${orderId} transitioned to status [${status}]`, "info");

    // Perform specific operations based on status transitions
    if (status === OrderStatus.DELIVERED && order.driverId) {
      // Credit driver wallet
      const farePlusTip = order.deliveryFee + 5.00;
      const driverRef = ref(database, `drivers/${order.driverId}`);
      get(driverRef).then((snap) => {
        if (snap.exists()) {
          const d = snap.val();
          update(driverRef, {
            earnings: (d.earnings || 0) + farePlusTip,
            wallet: (d.wallet || 0) + farePlusTip,
            status: "ONLINE",
            currentOrderId: null
          });
          
          // Also sync in driver users table
          update(ref(database, `users/drivers/${order.driverId}`), {
            earnings: (d.earnings || 0) + farePlusTip,
            wallet: (d.wallet || 0) + farePlusTip
          });
        }
      });

      // Send email to customer
      const customerEmail = order.customerPhone === customerUser?.phone ? customerUser?.email : "snehasishxofficial@gmail.com";
      sendPremiumEmail(
        customerEmail,
        `[Flavour Folds] Order Delivered Confirmation! 🎉`,
        "Order Delivered",
        `Hi ${order.customerName},<br><br>Artisan box from Flavour Folds is successfully delivered! Thank you for dining with us.<br><br>Please rate your experience inside our portal to earn points.`
      );
    }
  };

  // Courier Actions
  const courierRequestJob = (orderId: string, driverId: string) => {
    const driver = drivers.find(d => d.id === driverId);
    if (!driver) return;

    update(ref(database, `orders/${orderId}`), {
      courierRequested: true,
      courierOfferingId: driverId,
      courierOfferingName: driver.name,
      courierOfferingPhone: driver.phone
    });
    addAuditLog(`Courier ${driver.name} requested delivery dispatch of order ${orderId}`, "info");
  };

  const adminAcceptCourier = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order || !order.courierOfferingId) return;
    const dId = order.courierOfferingId;
    const driver = drivers.find(d => d.id === dId);
    if (!driver) return;

    update(ref(database, `orders/${orderId}`), {
      driverId: dId,
      driverName: order.courierOfferingName,
      driverPhone: order.courierOfferingPhone,
      driverCoords: driver.coords || RESTAURANT_COORDS,
      courierRequested: false
    });

    update(ref(database, `drivers/${dId}`), {
      status: "DELIVERING",
      currentOrderId: orderId
    });

    addAuditLog(`Admin accepted delivery courier ${order.courierOfferingName} for order ${orderId}`, "success");
  };

  const courierReachedKitchen = (orderId: string) => {
    update(ref(database, `orders/${orderId}`), { reachedKitchen: true });
    addAuditLog(`Courier driver arrived at Flavour Folds Kitchen for Order ${orderId}.`, "success");
  };

  // Kitchen Pickup Verification (Courier OTP Handoff)
  const courierRequestPickupOtp = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    const otp = String(Math.floor(1000 + Math.random() * 9000));

    update(ref(database, `orders/${orderId}`), {
      pickupOtp: otp,
      pickupOtpRequested: true
    });

    // Find driver email
    const driverEmail = driverUser && driverUser.name === order.driverName ? driverUser.email : "driver-delivery@gmail.com";
    const customerEmail = customerUser && customerUser.name === order.customerName ? customerUser.email : "customer-order@gmail.com";

    // Send styled emails
    sendPremiumEmail(
      customerEmail,
      `[Flavour Folds] Order Pickup Handoff OTP: ${otp}`,
      "Confirm Order Pickup at Kitchen",
      `Hello ${order.customerName},<br><br>Your order <b>${orderId}</b> is ready! Our courier partner <b>${order.driverName}</b> is at our kitchen to collect it. To confirm pickup, please share the OTP below with the delivery partner:<br><br><span style="font-size: 26px; font-weight: 800; color: #ea580c; tracking: 3px; background-color: #fef3c7; padding: 10px 20px; border-radius: 12px; display: inline-block; margin: 10px 0;">${otp}</span>`
    );

    sendPremiumEmail(
      driverEmail,
      `[Flavour Folds] Pickup Verification OTP: ${otp}`,
      "Collect Order from Kitchen",
      `Hi ${order.driverName},<br><br>Please enter this OTP in your portal to confirm pickup for order <b>${orderId}</b> at the kitchen:<br><br><span style="font-size: 26px; font-weight: 800; color: #ea580c; tracking: 3px; background-color: #fef3c7; padding: 10px 20px; border-radius: 12px; display: inline-block; margin: 10px 0;">${otp}</span>`
    );

    addAuditLog(`Generated kitchen pickup OTP for order ${orderId} and sent verification emails.`, "success");
  };

  // Doorstep delivery OTP verification — marks order DELIVERED, credits driver, sends emails
  const courierSubmitDeliveryOtp = (orderId: string, otp: string): boolean => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return false;

    if ((order as any).deliveryOtp === otp) {
      update(ref(database, `orders/${orderId}`), {
        status: OrderStatus.DELIVERED,
        otpVerified: true,
        deliveryOtp: null
      });

      // Credit driver
      if (order.driverId) {
        const farePlusTip = order.deliveryFee + 5.0;
        const driverRef = ref(database, `drivers/${order.driverId}`);
        get(driverRef).then((snap) => {
          if (snap.exists()) {
            const d = snap.val();
            update(driverRef, {
              earnings: (d.earnings || 0) + farePlusTip,
              wallet: (d.wallet || 0) + farePlusTip,
              status: "ONLINE",
              currentOrderId: null
            });
            update(ref(database, `users/drivers/${order.driverId}`), {
              earnings: (d.earnings || 0) + farePlusTip,
              wallet: (d.wallet || 0) + farePlusTip
            });
          }
        });
      }

      // Confirmation emails
      const driverEmail = driverUser?.email || "";
      const customerEmail = customerUser?.email || "";

      if (customerEmail) {
        sendPremiumEmail(
          customerEmail,
          `[Flavour Folds] 🎉 Order ${orderId} Delivered!`,
          "Your order has been delivered!",
          `Hi ${order.customerName},<br><br>Your Flavour Folds order <b>${orderId}</b> has been successfully delivered by <b>${order.driverName}</b>.<br><br>Thank you for ordering with us! We hope you enjoy your meal.<br><br>Earned loyalty points: <b>+${order.loyaltyPointsEarned}</b>`
        );
      }
      if (driverEmail) {
        sendPremiumEmail(
          driverEmail,
          `[Flavour Folds] Delivery Complete — Order ${orderId}`,
          "Delivery Successful!",
          `Hi ${order.driverName},<br><br>You have successfully delivered order <b>${orderId}</b> to ${order.address}.<br><br>Your earnings for this delivery: <b>$${(order.deliveryFee + 5.0).toFixed(2)}</b> have been credited to your wallet.`
        );
      }

      addAuditLog(`Order ${orderId} delivered successfully via doorstep OTP. Driver credited.`, "success");
      return true;
    } else {
      addAuditLog(`Doorstep OTP mismatch for order ${orderId}.`, "warning");
      return false;
    }
  };

  const courierVerifyPickupOtp = (orderId: string, otp: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return false;

    if (order.pickupOtp === otp) {
      update(ref(database, `orders/${orderId}`), {
        status: OrderStatus.PICKED_UP,
        pickupOtpVerified: true,
        pickupOtp: null
      });

      // Send dispatch emails
      const driverEmail = driverUser && driverUser.name === order.driverName ? driverUser.email : "driver-delivery@gmail.com";
      const customerEmail = customerUser && customerUser.name === order.customerName ? customerUser.email : "customer-order@gmail.com";

      sendPremiumEmail(
        customerEmail,
        `[Flavour Folds] Your order ${orderId} is dispatched!`,
        "Order Dispatched",
        `Hi ${order.customerName},<br><br>Great news! Your artisan food order has been verified and picked up by courier partner <b>${order.driverName}</b>. It is currently en-route to your location.<br><br><b>Estimated Delivery:</b> ${order.estimatedDeliveryTime}`
      );

      sendPremiumEmail(
        driverEmail,
        `[Flavour Folds] Handoff Confirmed!`,
        "Pickup Confirmed",
        `Hi ${order.driverName},<br><br>Handoff confirmed successfully. Please deliver the order to:<br>📍 <b>${order.address}</b>`
      );

      addAuditLog(`Order ${orderId} pickup verified successfully. Transited to PICKED_UP.`, "success");
      return true;
    } else {
      addAuditLog(`Pickup OTP verification failed for order ${orderId}.`, "warning");
      return false;
    }
  };
  const assignDriverToOrder = (orderId: string, driverId: string) => {
    const driver = drivers.find(d => d.id === driverId);
    if (!driver) return;
    update(ref(database, `orders/${orderId}`), {
      driverId,
      driverName: driver.name,
      driverPhone: driver.phone,
      driverCoords: driver.coords || RESTAURANT_COORDS
    });
    addAuditLog(`Admin linked driver ${driver.name} to order ${orderId}`, "success");
  };

  const rateOrder = (orderId: string, rating: number, comment: string) => {
    update(ref(database, `orders/${orderId}`), {
      satisfactionRating: rating,
      satisfactionComment: comment
    });
    addAuditLog(`Customer rated order ${orderId}: ${rating}⭐`, "success");
  };

  const rateMenuItem = (itemId: string, rating: number) => {
    const item = menuItems.find(i => i.id === itemId);
    if (!item) return;

    const oldRating = item.rating || 5.0;
    const nextRating = parseFloat(((oldRating * 4 + rating) / 5).toFixed(1));

    update(ref(database, `menu/${itemId}`), { rating: nextRating });
    addAuditLog(`MenuItem "${item.name}" updated rating to ${nextRating}⭐`, "success");
  };

  // Support Ticketing
  const createNewTicket = (subject: string, firstMessage: string) => {
    const ticketId = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
    const newTicket: SupportTicket = {
      id: ticketId,
      customerName: customerUser?.name || "Anonymous",
      subject,
      status: "OPEN",
      chatHistory: [
        { sender: "USER", text: firstMessage, time: new Date().toLocaleTimeString() }
      ]
    };

    set(ref(database, `supportTickets/${ticketId}`), newTicket);
    setActiveSupportTicket(newTicket);
    addAuditLog(`Created support ticket: "${subject}" (${ticketId})`, "info");

    setTimeout(() => {
      const responseText = "Hello Sneh! Thank you for contacting Flavour Folds Support. I've updated the kitchen and team about your query regarding '" + subject + "'. An agent will review it shortly.";
      sendChatMessage(ticketId, "AI", responseText);
    }, 1500);
  };

  const sendChatMessage = (ticketId: string, sender: "USER" | "SUPPORT" | "AI", text: string) => {
    const chatMsg = { sender, text, time: new Date().toLocaleTimeString() };
    const ticketRef = ref(database, `supportTickets/${ticketId}`);
    
    get(ticketRef).then((snap) => {
      if (snap.exists()) {
        const ticket = snap.val();
        const history = ticket.chatHistory || [];
        update(ticketRef, { chatHistory: [...history, chatMsg] });
      }
    });

    if (sender === "USER") {
      addAuditLog(`Support chat message sent.`, "info");
      setTimeout(() => {
        const botResponse = "This is a recorded confirmation from the Flavour Folds dispatch system. We have updated the details on file.";
        sendChatMessage(ticketId, "AI", botResponse);
      }, 2000);
    }
  };

  // Driver GPS Drift Simulation
  const simulateDriverDrift = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order || !order.driverId) return;

    const dest = order.gpsCoordinates;
    const current = order.driverCoords || RESTAURANT_COORDS;
    const latDiff = dest.lat - current.lat;
    const lngDiff = dest.lng - current.lng;
    const dist = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);

    let nextCoords: Coordinate;
    if (dist < 0.0005) {
      nextCoords = { ...dest };
      update(ref(database, `orders/${orderId}`), { status: OrderStatus.ARRIVED });
      addAuditLog(`Driver ${order.driverName} has arrived at customer's delivery target address!`, "alert");
    } else {
      nextCoords = {
        lat: current.lat + latDiff * 0.35,
        lng: current.lng + lngDiff * 0.35
      };
      addAuditLog(`Simulated driver movement closer to destination.`, "info");
    }

    update(ref(database, `orders/${orderId}`), { driverCoords: nextCoords });
    update(ref(database, `drivers/${order.driverId}`), { coords: nextCoords });
  };

  // System State Reset
  const triggerSystemReset = () => {
    remove(ref(database));
    setCart([]);
    setLoyaltyPoints(350);
    setHasSubscribedMembership(false);
    setCustomerLocation(CUSTOMER_DEFAULT_COORDS);
    setDetectedLocationName("742 Evergreen Terrace, Flavour Hills");
    setAuditLogs([]);
    addAuditLog("Ecosystem database wiped and reset in Firebase RTB.", "warning");
    
    // Trigger window reload to trigger default seed hooks
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  };

  // Type Adaptors (No-Op adapters to avoid compilation crashes in admin portal inputs)
  const syncUsersFromMongo = async () => {};
  const testAndSaveMongoConnection = async (uri: string) => {
    return { success: false, message: "MongoDB is disabled. Firebase RTB active." };
  };
  const testAndSaveSmtpConnection = async (host: string, port: number, secure: boolean, user: string, pass: string) => {
    return { success: true, message: "SMTP parameters locked to Gmail flavourfolds@gmail.com." };
  };

  return (
    <AppContext.Provider value={{
      currentPersona,
      setCurrentPersona,
      menuItems,
      setMenuItems,
      updateMenuItemPrice,
      publishMenuItem,
      orders,
      setOrders,
      drivers,
      setDrivers,
      coupons,
      publishCoupon,
      supportTickets,
      setSupportTickets,
      auditLogs,
      loyaltyPoints,
      addLoyaltyPoints,
      referralCode,
      hasSubscribedMembership,
      setHasSubscribedMembership,
      cart,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      clearCart,
      checkout,
      updateOrderStatus,
      assignDriverToOrder,
      rateOrder,
      addAuditLog,
      activeSupportTicket,
      setActiveSupportTicket,
      createNewTicket,
      sendChatMessage,
      customerLocation,
      setCustomerLocation,
      detectedLocationName,
      setDetectedLocationName,
      savedAddresses,
      addSavedAddress,
      simulateDriverDrift,
      triggerSystemReset,

      // AUTH & PERSISTENCE
      customerUser,
      setCustomerUser,
      driverUser,
      setDriverUser,
      isAdminAuthenticated,
      setIsAdminAuthenticated,
      customerLogout,
      driverLogout,
      adminLogout,

      // SMTP & MONGODB / FIREBASE SIMULATORS
      smtpOutbox,
      sendPremiumEmail,
      sendSMTP,
      clearSMTP,
      dbUsers,
      setDbUsers,
      checkEmailExists,
      sendAuthOtp,
      verifyAuthOtp,
      checkPasswordSignIn,
      registerCustomer,
      registerDriver,
      googleSignInCustomer,
      googleSignInDriver,
      deleteAccount,
      updateProfileDetails,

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

      // Delivery dispatcher
      courierRequestJob,
      adminAcceptCourier,
      courierReachedKitchen,
      courierRequestPickupOtp,
      courierVerifyPickupOtp,
      courierSubmitDeliveryOtp,

      // Rating update
      rateMenuItem
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
