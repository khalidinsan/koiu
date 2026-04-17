// ─── Config ─────────────────────────────────────────────────────────────────

export interface StoreConfig {
  id: number;
  store_name: string;
  admin_whatsapp: string;
  currency: string;
  pickup_address: string;
  pickup_coordinates: string | null;
  pickup_map_link: string;
  created_at: string | null;
  updated_at: string | null;
}

// ─── Coffee & Variants ───────────────────────────────────────────────────────

export interface CoffeeVariant {
  id: string;
  coffee_id: number | null;
  size: string;
  price: number;
  original_price: number;
  cost_price: number | null;
  profit_amount: number | null;
  profit_percentage: number | null;
  stock: number | null;
  available: boolean | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface Coffee {
  id: number;
  name: string;
  description: string;
  image: string;
  category: string;
  best_seller: boolean | null;
  created_at: string | null;
  updated_at: string | null;
  coffee_variants?: CoffeeVariant[];
}

// ─── Orders ──────────────────────────────────────────────────────────────────

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";

export type PaymentMethod = "cash" | "transfer";

export interface OrderItem {
  id: string;
  order_id: string | null;
  coffee_id: number | null;
  variant_id: string | null;
  coffee_name: string;
  variant_size: string;
  price: number;
  quantity: number;
  subtotal: number;
  notes: string | null;
  item_notes: string | null;
  created_at: string | null;
}

export interface OrderFee {
  id: string;
  order_id: string | null;
  fee_name: string;
  fee_amount: number;
  created_at: string | null;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_notes: string | null;
  total_amount: number;
  status: OrderStatus | null;
  payment_method: PaymentMethod | null;
  whatsapp_sent: boolean | null;
  pickup_time: string | null;
  created_at: string | null;
  updated_at: string | null;
  order_items?: OrderItem[];
  order_additional_fees?: OrderFee[];
}

// ─── Ingredients ─────────────────────────────────────────────────────────────

export interface IngredientCategory {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
  created_at: string | null;
}

export interface Ingredient {
  id: number;
  name: string;
  description: string | null;
  unit: string;
  cost_per_unit: number;
  supplier: string | null;
  package_size: number | null;
  package_price: number | null;
  last_package_update: string | null;
  minimum_stock: number | null;
  current_stock: number | null;
  is_active: boolean | null;
  category_id: number | null;
  created_at: string | null;
  updated_at: string | null;
  ingredient_categories?: IngredientCategory;
}

// ─── Recipes ─────────────────────────────────────────────────────────────────

export interface RecipeIngredient {
  id: number;
  recipe_id: number | null;
  ingredient_id: number | null;
  quantity: number;
  notes: string | null;
  cost: number | null;
  created_at: string | null;
  updated_at: string | null;
  ingredients?: Ingredient;
}

export interface VariantRecipe {
  id: number;
  variant_id: string | null;
  name: string;
  description: string | null;
  serving_size: number;
  estimated_cost: number | null;
  profit_margin: number | null;
  is_active: boolean | null;
  created_at: string | null;
  updated_at: string | null;
  recipe_ingredients?: RecipeIngredient[];
}

// ─── Purchases ──────────────────────────────────────────────────────────────

export interface PurchaseItem {
  id: number;
  purchase_id: number | null;
  ingredient_id: number | null;
  ingredient_name: string;
  quantity: number;
  package_size: number | null;
  unit_price: number;
  subtotal: number;
  notes: string | null;
  created_at: string | null;
  ingredients?: Ingredient;
}

export interface Purchase {
  id: number;
  purchase_number: string;
  supplier_name: string | null;
  total_amount: number;
  payment_method: string | null;
  notes: string | null;
  purchased_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  purchase_items?: PurchaseItem[];
}

// ─── Cash Flow ──────────────────────────────────────────────────────────────

export interface BalanceOverride {
  id: number;
  amount: number;
  effective_date: string;
  notes: string | null;
  created_by: number | null;
  created_at: string | null;
}

// ─── Admin ───────────────────────────────────────────────────────────────────

export interface AdminUser {
  id: number;
  email: string;
  password_hash: string;
  created_at: string | null;
  updated_at: string | null;
}

// ─── Cart (client-side state) ─────────────────────────────────────────────────

export interface CartItem {
  coffeeId: number;
  variantId: string;
  name: string;
  size: string;
  price: number;
  originalPrice: number;
  image: string;
  quantity: number;
  itemNotes: string;
}
