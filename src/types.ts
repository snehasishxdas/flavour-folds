/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum OrderStatus {
  PLACED = "PLACED",
  CONFIRMED = "CONFIRMED",
  PREPARING = "PREPARING",
  READY = "READY",
  PICKED_UP = "PICKED_UP",
  ARRIVED = "ARRIVED",
  DELIVERED = "DELIVERED",
  CANCELLED = "CANCELLED"
}

export enum UserPersona {
  CUSTOMER = "CUSTOMER",
  DELIVERY_PARTNER = "DELIVERY_PARTNER",
  RESTAURANT_STAFF = "RESTAURANT_STAFF",
  ADMIN = "ADMIN"
}

export interface CustomizationOption {
  name: string;
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  image: string;
  rating: number;
  tags: string[];
  customizations?: {
    sizes?: CustomizationOption[];
    extras?: CustomizationOption[];
  };
  nutrition?: {
    calories: number;
    protein: string;
    fat: string;
    carbs: string;
  };
}

export interface CartItem {
  id: string; // unique cart item id (to allow duplicate menu items with different customizations)
  menuItem: MenuItem;
  selectedSize?: CustomizationOption;
  selectedExtras: CustomizationOption[];
  specialInstructions: string;
  quantity: number;
  finalPrice: number;
}

export interface Coordinate {
  lat: number;
  lng: number;
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  address: string;
  gpsCoordinates: Coordinate;
  cartItems: CartItem[];
  subtotal: number;
  deliveryFee: number;
  tax: number;
  discount: number;
  total: number;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: "PENDING" | "PAID";
  orderTime: string;
  estimatedDeliveryTime: string;
  driverId?: string;
  driverName?: string;
  driverPhone?: string;
  driverCoords?: Coordinate;
  loyaltyPointsEarned: number;
  couponApplied?: string;
  satisfactionRating?: number;
  satisfactionComment?: string;
  courierRequested?: boolean;
  courierOfferingId?: string;
  courierOfferingName?: string;
  courierOfferingPhone?: string;
  reachedKitchen?: boolean;
  deliveryOtp?: string;
  otpVerified?: boolean;
  pickupOtp?: string;
  pickupOtpRequested?: boolean;
  pickupOtpVerified?: boolean;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  status: "ONLINE" | "OFFLINE" | "DELIVERING";
  currentOrderId?: string;
  wallet: number;
  earnings: number;
  rating: number;
  coords: Coordinate;
}

export interface SupportTicket {
  id: string;
  customerName: string;
  subject: string;
  status: "OPEN" | "RESOLVED";
  chatHistory: { sender: "USER" | "SUPPORT" | "AI"; text: string; time: string }[];
}

export interface Coupon {
  code: string;
  discountType: "PERCENT" | "FIXED";
  value: number;
  minOrder: number;
  description: string;
}
