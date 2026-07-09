export interface User {
  id: number;
  uid: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface Order {
  id: number;
  orderId: string;
  userId: number;
  productName: string;
  orderStatus: 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Refunded' | 'Pending';
  trackingNumber: string | null;
  createdAt: string;
}

export interface Ticket {
  id: number;
  userId: number;
  title: string;
  description: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'Escalated' | 'Resolved';
  createdAt: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  parts: { text: string }[];
  toolCalls?: {
    name: string;
    args: any;
    result: string;
  }[];
}

export interface AnalyticsSummary {
  totalOrders: number;
  totalTickets: number;
  ordersByStatus: Record<string, number>;
  ticketsByCategory: Record<string, number>;
  ticketsByStatus: Record<string, number>;
}
