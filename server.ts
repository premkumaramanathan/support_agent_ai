import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { getOrCreateUser, getUserOrders, getUserTickets, createTicket } from './src/db/repo.ts';
import { executeAgentTurn } from './src/lib/agent.ts';

const DEFAULT_USER_UID = 'default-support-user-uid';
const DEFAULT_USER_EMAIL = 'support-user@enterprise.com';
const DEFAULT_USER_NAME = 'Support User';

const getDefaultUser = async () => {
  return await getOrCreateUser(DEFAULT_USER_UID, DEFAULT_USER_EMAIL, DEFAULT_USER_NAME, null);
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Enable JSON request body parsing
  app.use(express.json());

  // ----------------------------------------------------
  // Backend API Routes (API routes go FIRST)
  // ----------------------------------------------------

  // Health check route
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'Support Agent API' });
  });

  // Get current user profile
  app.get('/api/auth/me', async (req, res) => {
    try {
      const dbUser = await getDefaultUser();
      res.json({ success: true, user: dbUser });
    } catch (err: any) {
      console.error('Error in /api/auth/me:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Get orders of the authenticated user
  app.get('/api/orders', async (req, res) => {
    try {
      const dbUser = await getDefaultUser();
      const ordersList = await getUserOrders(dbUser.id);
      res.json({ success: true, orders: ordersList });
    } catch (err: any) {
      console.error('Error in GET /api/orders:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Get tickets of the authenticated user
  app.get('/api/tickets', async (req, res) => {
    try {
      const dbUser = await getDefaultUser();
      const ticketsList = await getUserTickets(dbUser.id);
      res.json({ success: true, tickets: ticketsList });
    } catch (err: any) {
      console.error('Error in GET /api/tickets:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // File manual support ticket / complaint
  app.post('/api/tickets', async (req, res) => {
    try {
      const { title, description, category, priority } = req.body;

      if (!title || !description || !category) {
        return res.status(400).json({ error: 'Missing title, description, or category.' });
      }

      const dbUser = await getDefaultUser();
      const ticket = await createTicket(dbUser.id, title, description, category, 'Open', priority || 'Medium');
      res.json({ success: true, ticket });
    } catch (err: any) {
      console.error('Error in POST /api/tickets:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Analytics endpoint for dashboard visualization
  app.get('/api/analytics', async (req, res) => {
    try {
      const dbUser = await getDefaultUser();
      const ordersList = await getUserOrders(dbUser.id);
      const ticketsList = await getUserTickets(dbUser.id);

      // Group statuses
      const orderStatuses = ordersList.reduce((acc: any, ord) => {
        acc[ord.orderStatus] = (acc[ord.orderStatus] || 0) + 1;
        return acc;
      }, {});

      const ticketCategories = ticketsList.reduce((acc: any, t) => {
        acc[t.category] = (acc[t.category] || 0) + 1;
        return acc;
      }, {});

      const ticketStatuses = ticketsList.reduce((acc: any, t) => {
        acc[t.status] = (acc[t.status] || 0) + 1;
        return acc;
      }, {});

      res.json({
        success: true,
        summary: {
          totalOrders: ordersList.length,
          totalTickets: ticketsList.length,
          ordersByStatus: orderStatuses,
          ticketsByCategory: ticketCategories,
          ticketsByStatus: ticketStatuses,
        }
      });
    } catch (err: any) {
      console.error('Error in GET /api/analytics:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Agent Chat execution turn
  app.post('/api/chat', async (req, res) => {
    try {
      const { message, history } = req.body;

      if (!message) return res.status(400).json({ error: 'Missing chat message.' });

      const dbUser = await getDefaultUser();
      const turnResult = await executeAgentTurn(dbUser.id, dbUser.email, history || [], message);
      res.json({ success: true, ...turnResult });
    } catch (err: any) {
      console.error('Error in POST /api/chat:', err);
      res.status(500).json({ error: err.message || 'Chat turn execution failed.' });
    }
  });

  // ----------------------------------------------------
  // Vite Integration & Static Frontend Routing
  // ----------------------------------------------------

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express application server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
