import { ObjectId } from "mongodb";

export interface Admin {
  _id: ObjectId;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

export interface Token {
  _id: ObjectId;
  name: string;
  code: string;
  expiresAt: Date | null;
  revokedAt: Date | null;
  createdBy: ObjectId | null;
  createdAt: Date;
}

export interface TokenUsageLog {
  _id: ObjectId;
  tokenId: ObjectId;
  success: boolean;
  ip: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  userAgent: string | null;
  createdAt: Date;
}

export interface Notification {
  _id: ObjectId;
  type: string;
  message: string;
  tokenId: ObjectId | null;
  newIp: string | null;
  previousIp: string | null;
  location: string | null;
  previousLocation: string | null;
  previousAt: Date | null;
  readAt: Date | null;
  createdAt: Date;
}

export const COLLECTIONS = {
  admins: "admins",
  tokens: "tokens",
  tokenUsageLog: "token_usage_log",
  notifications: "notifications",
} as const;
