export type DeliveryMode = 'NOW' | 'SCHEDULED' | 'DELIVERY';
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'RECEIVED'
  | 'EN_PREPARATION'
  | 'READY'
  | 'READY_FOR_DELIVERY'
  | 'EN_ROUTE'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
export type ProductCategory = 'burger' | 'panini' | 'chawarma' | 'side' | 'drink' | 'dessert';

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: ProductCategory;
  image_url: string | null;
  available: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface DeliveryZone {
  id: string;
  name: string;
  code: string;
  base_fee: number;
  free_delivery_threshold: number;
  is_campus: boolean;
}

export interface Order {
  id: string;
  order_number: string;
  customer_phone: string;
  customer_name: string | null;
  customer_address: string | null;
  delivery_mode: DeliveryMode;
  delivery_zone_id: string | null;
  delivery_distance: number | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  payment_status: PaymentStatus;
  payment_method: string | null;
  status: OrderStatus;
  scheduled_time: string | null;
  notes: string | null;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}
