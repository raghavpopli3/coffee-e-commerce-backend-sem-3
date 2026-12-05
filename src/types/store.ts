export type UserRole = 'customer' | 'admin';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Address {
  _id: string;
  userId: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  productCount?: number;
  totalProductCount?: number;
}

export type RoastLevel = 'Light' | 'Medium' | 'Dark' | 'Equipment';

export interface ProductVariants {
  grindTypes: string[];
  bagSizes: string[];
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  origin: string;
  brewStyle?: string;
  price: number;
  images: string[];
  categoryId: Category | string;
  roastLevel: RoastLevel;
  tastingNotes: string[];
  variants: ProductVariants;
  stock: number;
  status: 'active' | 'draft';
  averageRating: number;
  reviewCount: number;
  createdAt: string;
}

export interface CartItemVariant {
  grindType: string;
  bagSize: string;
}

export interface CartItem {
  _id: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  roastLevel?: RoastLevel;
  origin?: string;
  stock: number;
  variant: CartItemVariant;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderTotals {
  subtotal: number;
  tax: number;
  shippingFee: number;
  totalAmount: number;
}

export interface CartData {
  _id?: string;
  items: CartItem[];
  totals: OrderTotals;
  itemCount: number;
}

export interface Review {
  _id: string;
  userId: { _id: string; name: string } | string;
  productId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type OrderStatus = 'Placed' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed';

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  slug: string;
  image: string;
  variant: CartItemVariant;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  note: string;
  timestamp: string;
}

export interface Order {
  _id: string;
  userId: { _id: string; name: string; email: string } | string;
  orderNumber: string;
  addressSnapshot: {
    fullName: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  itemsSnapshot: OrderItemSnapshot[];
  subtotal: number;
  tax: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: 'Simulated Card' | 'Simulated UPI';
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  statusHistory: OrderStatusEvent[];
  createdAt: string;
}

export interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface AdminAnalytics {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  totalCategories: number;
  lowStockThreshold: number;
  lowStockCount: number;
  outOfStockCount: number;
  lowStockProducts: Product[];
  recentOrders: Order[];
  ordersByStatus: Record<string, number>;
}
