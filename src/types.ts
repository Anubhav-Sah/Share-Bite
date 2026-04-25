import { Timestamp } from 'firebase/firestore';

export type UserRole = 'donor' | 'receiver' | 'admin';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  verified: boolean;
  rating: number;
  strikeCount: number;
  activeReservationsCount: number;
  createdAt: Timestamp;
}

export type FoodStatus = 'ACTIVE' | 'FULL' | 'EXPIRED' | 'CLOSED_BY_DONOR' | 'BLOCKED';

export interface FoodListing {
  id: string;
  donorId: string;
  title: string;
  description: string;
  imageUrl?: string;
  foodType: 'veg' | 'nonveg';
  quantityTotal: number;
  quantityAvailable: number;
  location: string;
  pickupStart: Timestamp;
  pickupEnd: Timestamp;
  expiryTime: Timestamp;
  status: FoodStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type ReservationStatus = 'PENDING' | 'PICKED' | 'CANCELLED' | 'NO_SHOW';

export interface Reservation {
  id: string;
  foodId: string;
  donorId: string;
  receiverId: string;
  quantity: number;
  status: ReservationStatus;
  reservedAt: Timestamp;
  cancelledAt?: Timestamp;
  pickedAt?: Timestamp;
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
  userMessage?: string;
}
