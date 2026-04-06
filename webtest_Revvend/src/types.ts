export type UserRole = 'buyer' | 'seller' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  role: UserRole;
  createdAt: string;
  phoneNumber?: string;
  address?: string;
}

export interface Category {
  id: string;
  name: string;
  parentId?: string;
  icon?: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  sellerId: string;
  categoryId: string;
  images: string[];
  rating: number;
  reviewCount: number;
  createdAt: string;
}

export interface Order {
  id: string;
  buyerId: string;
  totalPrice: number;
  status: 'pending' | 'shipping' | 'completed' | 'cancelled';
  paymentMethod: string;
  shippingAddress: string;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  sellerId: string;
}

export interface CartItem extends Product {
  cartQuantity: number;
}
