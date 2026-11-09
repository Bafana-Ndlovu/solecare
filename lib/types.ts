// Shapes of the database rows the app reads (PRD Section 10).

export type Role = 'customer' | 'runner';
export type Slot = '08:00-11:00' | '11:00-14:00' | '14:00-17:00';
export type OrderStatus =
  | 'booked'
  | 'collected'
  | 'cleaning'
  | 'ready_for_delivery'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';
export type CancelReason = 'customer_cancelled' | 'nothing_collected' | 'missed_pickups';
export type Tier = 'basic' | 'deep' | 'premium';
export type PairStatus = 'waiting' | 'photographed' | 'not_collected';
export type NotCollectedReason = 'customer_kept_it' | 'not_handed_over' | 'other';
export type PhotoType = 'top' | 'outer_side' | 'sole' | 'inside' | 'damage';
export type ReportReason = 'still_dirty' | 'damaged' | 'wrong_pair' | 'missing_item' | 'other';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';
export type PaymentMethod = 'cash' | 'eft';

export interface Suburb {
  id: string;
  name: string;
  is_active: boolean;
}

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  street: string | null;
  suburb_id: string | null;
  delivery_notes: string | null;
  role: Role;
  created_at: string;
}

export interface PairPhoto {
  id: string;
  pair_id: string;
  photo_type: PhotoType;
  storage_path: string;
  damage_note: string | null;
}

export interface Pair {
  id: string;
  order_id: string;
  position: number;
  name: string;
  tier: Tier;
  price: number;
  tag: string;
  pair_status: PairStatus;
  not_collected_reason: NotCollectedReason | null;
  pair_photos?: PairPhoto[];
}

export interface Notification {
  id: string;
  order_id: string;
  text: string;
  is_read: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: number;
  customer_id: string | null;
  runner_id: string | null;
  pickup_date: string;
  pickup_slot: Slot;
  street: string | null;
  suburb_id: string | null;
  delivery_notes: string | null;
  status: OrderStatus;
  cancel_reason: CancelReason | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  payment_status: 'unpaid' | 'paid';
  payment_method: PaymentMethod | null;
  is_late: boolean;
  missed_pickups: number;
  collected_at: string | null;
  cleaning_at: string | null;
  ready_at: string | null;
  out_for_delivery_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  photos_deleted_at: string | null;
  created_at: string;
  pairs?: Pair[];
  notifications?: Notification[];
  suburb?: { name: string } | null;
}

export interface Report {
  id: string;
  order_id: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  created_at: string;
}

export interface Rating {
  id: string;
  order_id: string;
  stars: number;
  comment: string | null;
}

export interface PaymentSettings {
  account_name: string;
  bank_name: string;
  account_number: string;
  branch_code: string;
}
