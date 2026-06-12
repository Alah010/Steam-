export interface Game {
  id: string;
  title: string;
  genre: string;
  price: number; // 0 for free/included, or amount in UAH
  description: string;
  detailedDescription: string;
  rating: number; // e.g. 4.8
  releaseDate: string;
  developer: string;
  publisher: string;
  bannerUrl: string;
  screenshots: string[];
  cloudGameId: 'space' | 'dash' | 'puzzle' | 'cs2' | 'hl3' | 'portal' | 'stalker' | 'dota2';
}

export interface Message {
  id: string;
  senderId: 'user' | 'gabe' | 'support' | 'friend_bogdan';
  senderName: string;
  text: string;
  timestamp: string; // ISO string or time representation
  isSystem?: boolean;
}

export interface TicketReply {
  id: string;
  senderName: string;
  senderRole: 'user' | 'support';
  text: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  category: 'technical' | 'billing' | 'account' | 'gabe_ Newell' | 'other';
  subject: string;
  initialMessage: string;
  status: 'open' | 'assigned' | 'processing' | 'resolved';
  createdAt: string;
  replies: TicketReply[];
}

export interface CloudSessionConfig {
  serverLocation: string;
  bitrateMbps: number;
  showFpsOverlay: boolean;
  simulatedPingMs: number;
}
