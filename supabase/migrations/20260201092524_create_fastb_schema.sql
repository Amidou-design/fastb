/*
  # fastB - Initial Database Schema
  
  ## Overview
  Complete database schema for fastB food ordering and delivery platform.
  
  ## New Tables
  
  ### 1. products
  - Product catalog (burgers, paninis, sides, drinks)
  - Fields: id, name, description, price, category, image_url, available, created_at
  
  ### 2. customers
  - Customer information
  - Fields: id, phone, name, default_address, whatsapp_notifications, created_at
  
  ### 3. delivery_zones
  - Delivery zone configuration (UAUBEN, LPRGO, distance-based)
  - Fields: id, name, code, base_fee, free_delivery_threshold, is_campus
  
  ### 4. orders
  - Main orders table
  - Fields: id, order_number, customer_id, delivery_mode, delivery_zone_id, delivery_address
  - Payment: subtotal, delivery_fee, total, payment_status, payment_method
  - Scheduling: scheduled_time, estimated_delivery_time
  - Status: status, notes, created_at, updated_at
  
  ### 5. order_items
  - Individual items in each order
  - Fields: id, order_id, product_id, quantity, unit_price, subtotal
  
  ### 6. order_status_history
  - Status change tracking for notifications
  - Fields: id, order_id, status, changed_by, notes, created_at
  
  ### 7. users
  - Authentication for operators and drivers
  - Fields: id, email, role (operator/driver), full_name, phone, active
  
  ## Security
  - RLS enabled on all tables
  - Customers can view their own orders
  - Operators and drivers have appropriate access policies
*/

-- Create enum types
CREATE TYPE delivery_mode_enum AS ENUM ('NOW', 'SCHEDULED', 'DELIVERY');
CREATE TYPE order_status_enum AS ENUM (
  'PENDING_PAYMENT',
  'PAID',
  'RECEIVED',
  'EN_PREPARATION',
  'READY',
  'READY_FOR_DELIVERY',
  'EN_ROUTE',
  'DELIVERED',
  'CANCELLED'
);
CREATE TYPE payment_status_enum AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');
CREATE TYPE user_role_enum AS ENUM ('operator', 'driver', 'admin');
CREATE TYPE product_category_enum AS ENUM ('burger', 'panini', 'chawarma', 'side', 'drink', 'dessert');

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  price integer NOT NULL CHECK (price >= 0),
  category product_category_enum NOT NULL DEFAULT 'burger',
  image_url text,
  available boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text UNIQUE NOT NULL,
  name text,
  default_address text,
  whatsapp_notifications boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Delivery zones table
CREATE TABLE IF NOT EXISTS delivery_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  base_fee integer NOT NULL DEFAULT 0 CHECK (base_fee >= 0),
  free_delivery_threshold integer DEFAULT 0,
  is_campus boolean DEFAULT false,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Users table (operators, drivers)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  role user_role_enum NOT NULL DEFAULT 'operator',
  full_name text NOT NULL,
  phone text,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  customer_phone text NOT NULL,
  customer_name text,
  customer_address text,
  
  delivery_mode delivery_mode_enum NOT NULL DEFAULT 'NOW',
  delivery_zone_id uuid REFERENCES delivery_zones(id) ON DELETE SET NULL,
  delivery_distance numeric(5,2),
  
  subtotal integer NOT NULL CHECK (subtotal >= 0),
  delivery_fee integer NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  total integer NOT NULL CHECK (total >= 0),
  
  payment_status payment_status_enum NOT NULL DEFAULT 'PENDING',
  payment_method text,
  payment_transaction_id text,
  
  status order_status_enum NOT NULL DEFAULT 'PENDING_PAYMENT',
  scheduled_time timestamptz,
  estimated_delivery_time timestamptz,
  
  notes text,
  cancellation_reason text,
  
  assigned_driver_id uuid REFERENCES users(id) ON DELETE SET NULL,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Order items table
CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price integer NOT NULL CHECK (unit_price >= 0),
  subtotal integer NOT NULL CHECK (subtotal >= 0),
  created_at timestamptz DEFAULT now()
);

-- Order status history table
CREATE TABLE IF NOT EXISTS order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status order_status_enum NOT NULL,
  changed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_orders_customer_phone ON orders(customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id ON order_status_history(order_id);

-- Enable Row Level Security
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Products: Public can view available products
CREATE POLICY "Anyone can view available products"
  ON products FOR SELECT
  USING (available = true);

CREATE POLICY "Authenticated users can view all products"
  ON products FOR SELECT
  TO authenticated
  USING (true);

-- Customers: Can view their own data
CREATE POLICY "Customers can view own data"
  ON customers FOR SELECT
  USING (phone = current_setting('request.jwt.claims', true)::json->>'phone');

CREATE POLICY "Customers can update own data"
  ON customers FOR UPDATE
  USING (phone = current_setting('request.jwt.claims', true)::json->>'phone')
  WITH CHECK (phone = current_setting('request.jwt.claims', true)::json->>'phone');

CREATE POLICY "Anyone can insert customer data"
  ON customers FOR INSERT
  WITH CHECK (true);

-- Delivery zones: Public can view active zones
CREATE POLICY "Anyone can view active delivery zones"
  ON delivery_zones FOR SELECT
  USING (active = true);

-- Orders: Customers can view their orders, operators can view all
CREATE POLICY "Customers can view own orders"
  ON orders FOR SELECT
  USING (
    customer_phone = current_setting('request.jwt.claims', true)::json->>'phone'
  );

CREATE POLICY "Authenticated staff can view all orders"
  ON orders FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Anyone can create orders"
  ON orders FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Authenticated staff can update orders"
  ON orders FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Order items: Follow order policies
CREATE POLICY "Anyone can view order items for their orders"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_items.order_id 
      AND orders.customer_phone = current_setting('request.jwt.claims', true)::json->>'phone'
    )
  );

CREATE POLICY "Authenticated staff can view all order items"
  ON order_items FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Anyone can insert order items"
  ON order_items FOR INSERT
  WITH CHECK (true);

-- Order status history: Can be viewed by customer or staff
CREATE POLICY "Customers can view status history for their orders"
  ON order_status_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_status_history.order_id 
      AND orders.customer_phone = current_setting('request.jwt.claims', true)::json->>'phone'
    )
  );

CREATE POLICY "Authenticated staff can view all status history"
  ON order_status_history FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated staff can insert status history"
  ON order_status_history FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Users: Only authenticated can view
CREATE POLICY "Authenticated users can view users"
  ON users FOR SELECT
  TO authenticated
  USING (true);

-- Insert default delivery zones
INSERT INTO delivery_zones (name, code, base_fee, free_delivery_threshold, is_campus) VALUES
  ('UAUBEN Campus', 'UAUBEN', 199, 2000, true),
  ('LPRGO Campus', 'LPRGO', 199, 2000, true),
  ('Hors Campus', 'OUT_CAMPUS', 500, 0, false)
ON CONFLICT (code) DO NOTHING;

-- Insert sample products
INSERT INTO products (name, description, price, category, available) VALUES
  ('Burger Classic', '2 tranches de viande, sauce maison, salade, tomate', 1000, 'burger', true),
  ('Burger Deluxe', '3 tranches de viande, fromage, bacon, sauce spéciale', 1500, 'burger', true),
  ('Panini Poulet', 'Poulet grillé, légumes, sauce curry', 800, 'panini', true),
  ('Panini Viande', 'Viande hachée, fromage, légumes grillés', 900, 'panini', true),
  ('Chawarma Poulet', 'Poulet mariné, légumes frais, sauce blanche', 700, 'chawarma', true),
  ('Chawarma Mixte', 'Poulet et viande, légumes, sauce spéciale', 900, 'chawarma', true),
  ('Frites', 'Portion de frites croustillantes', 300, 'side', true),
  ('Coca Cola 33cl', 'Boisson gazeuse', 250, 'drink', true),
  ('Eau Minérale 50cl', 'Eau minérale fraîche', 200, 'drink', true)
ON CONFLICT DO NOTHING;
