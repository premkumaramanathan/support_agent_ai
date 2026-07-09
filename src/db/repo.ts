import { eq, and } from 'drizzle-orm';
import { db } from './index.ts';
import { users, orders, tickets } from './schema.ts';

// Get or create user (useful for SSO sync and logins)
export async function getOrCreateUser(uid: string, email: string, fullName: string, passwordHash?: string | null) {
  try {
    const result = await db.insert(users)
      .values({
        uid,
        email: email.toLowerCase(),
        fullName,
        passwordHash: passwordHash || null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email.toLowerCase(),
          fullName,
          ...(passwordHash ? { passwordHash } : {}),
        },
      })
      .returning();

    const user = result[0];

    // Auto-seed the 10 standard orders if the user has no orders
    const existingOrders = await db.select().from(orders).where(eq(orders.userId, user.id));
    if (existingOrders.length === 0) {
      await db.insert(orders).values([
        { orderId: 'ORD1001', userId: user.id, productName: 'Wireless Mouse', orderStatus: 'Delivered', trackingNumber: 'TRK874521', createdAt: new Date('2026-07-01T12:00:00Z') },
        { orderId: 'ORD1002', userId: user.id, productName: 'Mechanical Keyboard', orderStatus: 'Shipped', trackingNumber: 'TRK874522', createdAt: new Date('2026-07-02T12:00:00Z') },
        { orderId: 'ORD1003', userId: user.id, productName: 'USB-C Hub', orderStatus: 'Processing', trackingNumber: 'TRK874523', createdAt: new Date('2026-07-02T14:00:00Z') },
        { orderId: 'ORD1004', userId: user.id, productName: '24-inch Monitor', orderStatus: 'Delivered', trackingNumber: 'TRK874524', createdAt: new Date('2026-07-03T12:00:00Z') },
        { orderId: 'ORD1005', userId: user.id, productName: 'Gaming Headset', orderStatus: 'Cancelled', trackingNumber: 'TRK874525', createdAt: new Date('2026-07-03T15:00:00Z') },
        { orderId: 'ORD1006', userId: user.id, productName: 'Laptop Stand', orderStatus: 'Pending', trackingNumber: 'TRK874526', createdAt: new Date('2026-07-04T10:00:00Z') },
        { orderId: 'ORD1007', userId: user.id, productName: 'External SSD 1TB', orderStatus: 'Shipped', trackingNumber: 'TRK874527', createdAt: new Date('2026-07-04T16:00:00Z') },
        { orderId: 'ORD1008', userId: user.id, productName: 'Webcam HD', orderStatus: 'Delivered', trackingNumber: 'TRK874528', createdAt: new Date('2026-07-05T09:00:00Z') },
        { orderId: 'ORD1009', userId: user.id, productName: 'Bluetooth Speaker', orderStatus: 'Processing', trackingNumber: 'TRK874529', createdAt: new Date('2026-07-05T13:00:00Z') },
        { orderId: 'ORD1010', userId: user.id, productName: 'Wireless Charger', orderStatus: 'Pending', trackingNumber: 'TRK874530', createdAt: new Date('2026-07-05T17:00:00Z') },
      ]);
    }

    return user;
  } catch (error) {
    console.error('getOrCreateUser database error:', error);
    throw new Error('Database error during user registration/sync.', { cause: error });
  }
}

// Get user by email (useful for local registration validations)
export async function getUserByEmail(email: string) {
  try {
    const result = await db.select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()));
    return result[0] || null;
  } catch (error) {
    console.error('getUserByEmail database error:', error);
    throw new Error('Database error while checking user email.', { cause: error });
  }
}

// Get user by UID
export async function getUserByUid(uid: string) {
  try {
    const result = await db.select()
      .from(users)
      .where(eq(users.uid, uid));
    return result[0] || null;
  } catch (error) {
    console.error('getUserByUid database error:', error);
    throw new Error('Database error while retrieving user profile.', { cause: error });
  }
}

// Get user orders
export async function getUserOrders(userId: number) {
  try {
    const result = await db.select()
      .from(orders)
      .where(eq(orders.userId, userId));
    return result;
  } catch (error) {
    console.error('getUserOrders database error:', error);
    throw new Error('Database error while retrieving user orders.', { cause: error });
  }
}

// Get specific order details
export async function getOrderDetails(orderId: string) {
  try {
    const result = await db.select()
      .from(orders)
      .where(eq(orders.orderId, orderId));
    return result[0] || null;
  } catch (error) {
    console.error('getOrderDetails database error:', error);
    throw new Error('Database error while retrieving order details.', { cause: error });
  }
}

// Update order status (e.g. process refunds)
export async function updateOrderStatus(orderId: string, status: string) {
  try {
    const result = await db.update(orders)
      .set({ orderStatus: status })
      .where(eq(orders.orderId, orderId))
      .returning();
    return result[0] || null;
  } catch (error) {
    console.error('updateOrderStatus database error:', error);
    throw new Error('Database error while updating order status.', { cause: error });
  }
}

// Create support ticket or file complaint
export async function createTicket(userId: number, title: string, description: string, category: string, status: string = 'Open', priority: string = 'Medium') {
  try {
    const result = await db.insert(tickets)
      .values({
        userId,
        title,
        description,
        category, // 'Complaint', 'Billing', 'Technical', 'General'
        status, // 'Open', 'Escalated', 'Resolved'
        priority, // 'Low', 'Medium', 'High'
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('createTicket database error:', error);
    throw new Error('Database error while creating support ticket.', { cause: error });
  }
}

// Retrieve tickets/complaints for a user
export async function getUserTickets(userId: number) {
  try {
    const result = await db.select()
      .from(tickets)
      .where(eq(tickets.userId, userId));
    return result;
  } catch (error) {
    console.error('getUserTickets database error:', error);
    throw new Error('Database error while retrieving support tickets.', { cause: error });
  }
}
