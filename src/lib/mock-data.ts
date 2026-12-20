import { Product } from "@/types/product";

// Local examples from supabase/laptop_seed.sql.
export const products: Product[] = [
  {
    "id": "M01",
    "name": "Atlas Study 14",
    "slug": "m01-atlas-study-14",
    "price": 12500000,
    "stock": 7,
    "description": "Core i5 · Intel Iris Xe · RAM 16 GB · SSD 512 GB · Pin 57 Wh · 1.35 kg",
    "thumbnail_url": "/laptop-study.svg",
    "laptop": {
      "sku": "M01",
      "brand": "Atlas",
      "cpu": "Core i5",
      "gpu": "Intel Iris Xe",
      "cpu_score": 56,
      "gpu_score": 22,
      "ram_gb": 16,
      "ssd_gb": 512,
      "battery_wh": 57,
      "weight_kg": 1.35,
      "group": "study"
    },
    "category_id": "study",
    "category": {
      "id": "study",
      "name": "study",
      "slug": "study"
    },
    "created_at": "2026-01-01T00:00:00Z"
  },
  {
    "id": "M02",
    "name": "Atlas Pro 15",
    "slug": "m02-atlas-pro-15",
    "price": 18900000,
    "stock": 5,
    "description": "Core i7 · GeForce RTX 3050 · RAM 16 GB · SSD 512 GB · Pin 63 Wh · 1.6 kg",
    "thumbnail_url": "/laptop-office.svg",
    "laptop": {
      "sku": "M02",
      "brand": "Atlas",
      "cpu": "Core i7",
      "gpu": "GeForce RTX 3050",
      "cpu_score": 74,
      "gpu_score": 50,
      "ram_gb": 16,
      "ssd_gb": 512,
      "battery_wh": 63,
      "weight_kg": 1.6,
      "group": "office"
    },
    "category_id": "office",
    "category": {
      "id": "office",
      "name": "office",
      "slug": "office"
    },
    "created_at": "2026-01-01T00:00:00Z"
  },
  {
    "id": "M03",
    "name": "Nova Creator 16",
    "slug": "m03-nova-creator-16",
    "price": 26900000,
    "stock": 2,
    "description": "Ryzen 7 · GeForce RTX 4060 · RAM 32 GB · SSD 1024 GB · Pin 76 Wh · 1.9 kg",
    "thumbnail_url": "/laptop-design.svg",
    "laptop": {
      "sku": "M03",
      "brand": "Nova",
      "cpu": "Ryzen 7",
      "gpu": "GeForce RTX 4060",
      "cpu_score": 84,
      "gpu_score": 76,
      "ram_gb": 32,
      "ssd_gb": 1024,
      "battery_wh": 76,
      "weight_kg": 1.9,
      "group": "design"
    },
    "category_id": "design",
    "category": {
      "id": "design",
      "name": "design",
      "slug": "design"
    },
    "created_at": "2026-01-01T00:00:00Z"
  },
  {
    "id": "M04",
    "name": "Nova Game 15",
    "slug": "m04-nova-game-15",
    "price": 23900000,
    "stock": 1,
    "description": "Core i7 · GeForce RTX 4070 · RAM 16 GB · SSD 1024 GB · Pin 70 Wh · 2.2 kg",
    "thumbnail_url": "/laptop-gaming.svg",
    "laptop": {
      "sku": "M04",
      "brand": "Nova",
      "cpu": "Core i7",
      "gpu": "GeForce RTX 4070",
      "cpu_score": 82,
      "gpu_score": 85,
      "ram_gb": 16,
      "ssd_gb": 1024,
      "battery_wh": 70,
      "weight_kg": 2.2,
      "group": "gaming"
    },
    "category_id": "gaming",
    "category": {
      "id": "gaming",
      "name": "gaming",
      "slug": "gaming"
    },
    "created_at": "2026-01-01T00:00:00Z"
  }
];

export interface MockOrder {
  id: string;
  user_id: string;
  total_amount: number;
  status: string;
  created_at: string;
  shipping_address: { name: string };
  items?: any[];
}

export const orders: MockOrder[] = [
  {
    id: 'OL-9821',
    user_id: 'user1',
    total_amount: 1250000,
    status: 'shipped',
    created_at: new Date().toISOString(),
    shipping_address: { name: 'Vance Sterling' }
  },
  {
    id: 'OL-9820',
    user_id: 'user2',
    total_amount: 850000,
    status: 'pending',
    created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
    shipping_address: { name: 'Elena Draken' }
  },
  {
    id: 'OL-9819',
    user_id: 'user3',
    total_amount: 4120000,
    status: 'shipped',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    shipping_address: { name: 'Marcus Thorne' }
  },
  {
    id: 'OL-9818',
    user_id: 'user4',
    total_amount: 2100000,
    status: 'cancelled',
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    shipping_address: { name: 'Cora Vane' }
  }
];

export const categories = products.map((product) => product.category!);
export const testimonials = [];
export const flashDeals = products.slice(0, 2);
