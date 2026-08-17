export interface StoreProduct {
  _id: string;
  slug: string;
  name: string;
  shortDescription: string;
  price: number;
  salePrice: number | null;
  discountPercent: number | null;
  thumbnailUrl: string | null;
  categoryId: string | null;
  categoryName: string;
  featured: boolean;
  bestseller: boolean;
  rating: { avg: number; count: number };
  format: string;
  fileSize: string;
  createdAt: number;
}

export interface ProductFile {
  name: string;
  storageId: string;
  size: number;
  format?: string;
}

export interface ProductReview {
  _id: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: number;
}

export interface ProductDetail extends StoreProduct {
  description: string;
  tags: string[];
  gallery: string[];
  files: ProductFile[];
  features: string[];
  whatsIncluded: string[];
  license: string;
  requirements: string;
  demoUrl: string;
  format: string;
  fileSize: string;
  purchaseOnce: boolean;
  downloadLimit: number | null;
  reviews: ProductReview[];
}

export type OrderStatus =
  | "pending"
  | "submitted"
  | "approved"
  | "rejected"
  | "info_requested";

export interface OrderSummary {
  _id: string;
  orderNumber: string;
  total: number;
  paymentStatus: OrderStatus;
  paymentMethod: string | null;
  createdAt: number;
  approvedAt: number | null;
  itemCount: number;
  itemNames: string[];
}

export interface DownloadGroup {
  orderId: string;
  orderNumber: string;
  approvedAt: number;
  productId: string;
  productName: string;
  productSlug: string;
  files: {
    fileName: string;
    storageId: string;
    size: number;
    url: string;
    downloads: number;
    limit: number | null;
    remaining: number | null;
  }[];
}
