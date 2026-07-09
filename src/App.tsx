import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, Bar, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie
} from 'recharts';
import Markdown from 'react-markdown';
import { 
  User, 
  Order, 
  Ticket, 
  ChatMessage, 
  AnalyticsSummary 
} from './types.ts';
import { 
  MessageSquare, 
  ShoppingBag, 
  ClipboardList, 
  LayoutDashboard, 
  LogOut, 
  Send, 
  User as UserIcon, 
  Lock, 
  Mail, 
  Plus, 
  CheckCircle, 
  AlertCircle, 
  Sparkles, 
  ArrowRight,
  ShieldAlert,
  HelpCircle,
  Truck,
  RotateCcw,
  Clock,
  Loader2,
  FileText,
  Search,
  Activity,
  History,
  CreditCard,
  Package,
  Wrench,
  LogIn,
  Filter,
  Trash2
} from 'lucide-react';

export default function App() {
  // Application Session State
  const [dbUser, setDbUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Application Data State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'chat' | 'orders' | 'tickets'>('dashboard');
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [dataLoading, setDataLoading] = useState<boolean>(false);

  // Support Chat State
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);

  // New Support Ticket Form State
  const [ticketTitle, setTicketTitle] = useState<string>('');
  const [ticketDescription, setTicketDescription] = useState<string>('');
  const [ticketCategory, setTicketCategory] = useState<string>('General');
  const [ticketPriority, setTicketPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [ticketLoading, setTicketLoading] = useState<boolean>(false);
  const [ticketSuccess, setTicketSuccess] = useState<string>('');
  const [ticketError, setTicketError] = useState<string>('');

  // Search & Filter State
  const [orderSearchTerm, setOrderSearchTerm] = useState<string>('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [ticketCategoryFilter, setTicketCategoryFilter] = useState<string>('All');
  const orderSearchInputRef = useRef<HTMLInputElement>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Load Session and Profile on Mount
  useEffect(() => {
    const initApp = async () => {
      try {
        await fetchProfileAndData();
      } catch (err) {
        console.error("Initialization error:", err);
      } finally {
        setLoading(false);
      }
    };
    initApp();
  }, []);

  // Scroll Chat to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, chatLoading]);

  // Fetch all database records for the authenticated user
  const fetchProfileAndData = async () => {
    setDataLoading(true);
    try {
      // 1. Fetch user profile
      const meRes = await fetch('/api/auth/me');
      if (meRes.ok) {
        const meData = await meRes.json();
        setDbUser(meData.user);
      }

      // 2. Fetch Orders
      const ordersRes = await fetch('/api/orders');
      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        setOrders(ordersData.orders);
      }

      // 3. Fetch Tickets
      const ticketsRes = await fetch('/api/tickets');
      if (ticketsRes.ok) {
        const ticketsData = await ticketsRes.json();
        setTickets(ticketsData.tickets);
      }

      // 4. Fetch Analytics Summary
      const analyticsRes = await fetch('/api/analytics');
      if (analyticsRes.ok) {
        const analyticsData = await analyticsRes.json();
        setAnalytics(analyticsData.summary);
      }
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
    } finally {
      setDataLoading(false);
    }
  };

  // Create Manual Ticket Handler
  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketTitle || !ticketDescription) {
      setTicketError("Title and description are required.");
      return;
    }
    setTicketError('');
    setTicketSuccess('');
    setTicketLoading(true);

    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: ticketTitle,
          description: ticketDescription,
          category: ticketCategory,
          priority: ticketPriority
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const formattedTktId = `TKT${String(data.ticket.id).padStart(3, '0')}`;
        setTicketSuccess(`Support ticket ${formattedTktId} filed successfully! Status: Open, Date: ${new Date().toLocaleDateString()}`);
        setTicketTitle('');
        setTicketDescription('');
        setTicketCategory('General');
        setTicketPriority('Medium');
        
        // Refresh profile data in background
        fetchProfileAndData();
      } else {
        throw new Error(data.error || "Failed to create support ticket.");
      }
    } catch (err: any) {
      setTicketError(err.message || "Failed to submit ticket.");
    } finally {
      setTicketLoading(false);
    }
  };

  // Clear Chat History to start a new conversation
  const handleClearChat = () => {
    setChatHistory([]);
    setChatInput('');
  };

  // Send Message to Support Agent Chat
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsgText = chatInput;
    setChatInput('');
    setChatLoading(true);

    // Update history locally instantly
    const userMessage: ChatMessage = {
      role: 'user',
      parts: [{ text: userMsgText }]
    };
    setChatHistory((prev) => [...prev, userMessage]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userMsgText,
          history: chatHistory.map(msg => ({ role: msg.role, parts: msg.parts }))
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const botMessage: ChatMessage = {
          role: 'model',
          parts: [{ text: data.text }],
          toolCalls: data.toolCalls
        };
        setChatHistory((prev) => [...prev, botMessage]);
        
        // Refresh background stats, as orders or tickets might have been updated/created!
        fetchProfileAndData();
      } else {
        throw new Error(data.error || "Agent failed to respond.");
      }
    } catch (err: any) {
      console.error("Chat message error:", err);
      setChatHistory((prev) => [
        ...prev,
        {
          role: 'model',
          parts: [{ text: `🚨 **System Error:** ${err.message || "Failed to contact GenAI agent server. Please try again."}` }]
        }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Quick Chat Actions (Clicking order status or refund from tabs)
  const triggerQuickChat = (promptText: string) => {
    setChatInput(promptText);
    setActiveTab('chat');
  };

  // Auth Screen loading check
  if (loading || !dbUser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-slate-800">
        <Loader2 className="w-12 h-12 text-slate-900 animate-spin mb-4" />
        <h2 className="text-lg font-medium tracking-tight font-sans">Connecting to Support AI database...</h2>
      </div>
    );
  }

  // ----------------------------------------------------
  // Helper to Format Recharts Data
  // ----------------------------------------------------
  const orderChartData = analytics ? Object.entries(analytics.ordersByStatus).map(([status, count]) => ({
    name: status,
    Count: count,
  })) : [];

  const ticketCategoryChartData = analytics ? Object.entries(analytics.ticketsByCategory).map(([cat, count]) => ({
    name: cat,
    Tickets: count,
  })) : [];

  const ticketStatusChartData = analytics ? Object.entries(analytics.ticketsByStatus).map(([status, count]) => ({
    name: status,
    value: count,
  })) : [];

  const COLORS = ['#4f46e5', '#6366f1', '#818cf8', '#94a3b8', '#cbd5e1'];

  // Main Dashboard View
  return (
    <div className="min-h-screen bg-slate-50/70 font-sans flex flex-col">
      {/* Header Panel */}
      <header className="bg-white border-b border-slate-200/60 px-6 py-4 flex items-center justify-between shadow-xs shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-base shadow-sm">
            Σ
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-slate-900 flex items-center gap-2">
              SupportAI <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-100/60 font-mono text-indigo-600 font-normal">STABLE</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-mono">CONSOLE ID: {dbUser.uid.substring(0, 8).toUpperCase()}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-semibold text-slate-800">{dbUser.fullName}</span>
            <span className="text-[10px] text-slate-400 font-mono">{dbUser.email}</span>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar Navigation */}
        <nav className="w-16 md:w-56 bg-white border-r border-slate-200/60 p-3.5 flex flex-col gap-1 shrink-0 overflow-y-auto">
          {/* Main Controls */}
          <button 
            onClick={() => {
              setActiveTab('dashboard');
              setTicketCategoryFilter('All');
              setOrderStatusFilter('All');
              setOrderSearchTerm('');
            }}
            className={`w-full py-2 px-3 rounded-xl flex items-center gap-3 transition-all text-xs font-medium cursor-pointer ${activeTab === 'dashboard' ? 'bg-indigo-50/70 text-indigo-600 border border-indigo-100/50 shadow-xs font-semibold' : 'text-slate-500 border border-transparent hover:text-slate-800 hover:bg-slate-50'}`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline">Dashboard</span>
          </button>

          <button 
            onClick={() => setActiveTab('chat')}
            className={`w-full py-2 px-3 rounded-xl flex items-center gap-3 transition-all text-xs font-medium cursor-pointer ${activeTab === 'chat' ? 'bg-indigo-50/70 text-indigo-600 border border-indigo-100/50 shadow-xs font-semibold' : 'text-slate-500 border border-transparent hover:text-slate-800 hover:bg-slate-50'}`}
          >
            <div className="relative">
              <MessageSquare className="w-4 h-4 shrink-0" />
              {chatHistory.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-indigo-500 ring-1 ring-white"></span>
              )}
            </div>
            <span className="hidden md:inline">AI Support</span>
          </button>

          <button 
            onClick={() => {
              setActiveTab('tickets');
              setTicketCategoryFilter('All');
            }}
            className={`w-full py-2 px-3 rounded-xl flex items-center gap-3 transition-all text-xs font-medium cursor-pointer ${activeTab === 'tickets' && ticketCategoryFilter === 'All' ? 'bg-indigo-50/70 text-indigo-600 border border-indigo-100/50 shadow-xs font-semibold' : 'text-slate-500 border border-transparent hover:text-slate-800 hover:bg-slate-50'}`}
          >
            <ClipboardList className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline">All Support Tickets</span>
            {tickets.length > 0 && (
              <span className="hidden md:inline text-[10px] bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full border border-indigo-100/50 ml-auto font-mono">{tickets.length}</span>
            )}
          </button>

          {/* Section: Order Management */}
          <div className="pt-3 pb-1">
            <span className="px-3 text-[10px] font-mono tracking-wider font-bold text-slate-400 uppercase block leading-none">Order Management</span>
            <div className="w-full border-t border-slate-100 my-1 md:hidden"></div>
          </div>

          <button 
            onClick={() => {
              setActiveTab('orders');
              setOrderStatusFilter('All');
              setOrderSearchTerm('');
            }}
            className={`w-full py-2 px-3 rounded-xl flex items-center gap-3 transition-all text-xs font-medium cursor-pointer ${activeTab === 'orders' && orderStatusFilter === 'All' && !orderSearchTerm ? 'bg-indigo-50/70 text-indigo-600 border border-indigo-100/50 shadow-xs font-semibold' : 'text-slate-500 border border-transparent hover:text-slate-800 hover:bg-slate-50'}`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline">View Orders</span>
          </button>

          <button 
            onClick={() => {
              setActiveTab('orders');
              setOrderStatusFilter('Processing');
            }}
            className={`w-full py-2 px-3 rounded-xl flex items-center gap-3 transition-all text-xs font-medium cursor-pointer ${activeTab === 'orders' && orderStatusFilter === 'Processing' ? 'bg-indigo-50/70 text-indigo-600 border border-indigo-100/50 shadow-xs font-semibold' : 'text-slate-500 border border-transparent hover:text-slate-800 hover:bg-slate-50'}`}
          >
            <Activity className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline">Order Status</span>
          </button>

          <button 
            onClick={() => {
              setActiveTab('orders');
              setOrderStatusFilter('Delivered'); // filter for completed history
            }}
            className={`w-full py-2 px-3 rounded-xl flex items-center gap-3 transition-all text-xs font-medium cursor-pointer ${activeTab === 'orders' && orderStatusFilter === 'Delivered' ? 'bg-indigo-50/70 text-indigo-600 border border-indigo-100/50 shadow-xs font-semibold' : 'text-slate-500 border border-transparent hover:text-slate-800 hover:bg-slate-50'}`}
          >
            <History className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline">Order History</span>
          </button>

          {/* Section: Categories */}
          <div className="pt-3 pb-1">
            <span className="px-3 text-[10px] font-mono tracking-wider font-bold text-slate-400 uppercase block leading-none">Categories</span>
            <div className="w-full border-t border-slate-100 my-1 md:hidden"></div>
          </div>

          {[
            { name: 'Billing', icon: CreditCard, color: 'text-sky-500' },
            { name: 'Orders', icon: Package, color: 'text-amber-500' },
            { name: 'Technical Issue', icon: Wrench, color: 'text-indigo-500' },
            { name: 'Refund', icon: RotateCcw, color: 'text-rose-500' },
            { name: 'Shipping', icon: Truck, color: 'text-blue-500' }
          ].map((cat) => {
            const IconComp = cat.icon;
            const isSelected = activeTab === 'tickets' && ticketCategoryFilter === cat.name;
            return (
              <button 
                key={cat.name}
                onClick={() => {
                  setActiveTab('tickets');
                  setTicketCategoryFilter(cat.name);
                  setTicketCategory(cat.name);
                }}
                className={`w-full py-2 px-3 rounded-xl flex items-center gap-2.5 transition-all text-[11px] font-medium cursor-pointer ${isSelected ? 'bg-indigo-50/70 text-indigo-600 border border-indigo-100/50 shadow-xs font-semibold' : 'text-slate-500 border border-transparent hover:text-slate-800 hover:bg-slate-50'}`}
              >
                <IconComp className={`w-3.5 h-3.5 shrink-0 ${cat.color}`} />
                <span className="hidden md:inline truncate">{cat.name}</span>
              </button>
            );
          })}

          <div className="mt-auto p-3 border border-slate-100 rounded-xl bg-slate-50/80 text-slate-400 hidden md:flex flex-col gap-1 font-mono text-[9px] shrink-0">
            <span className="text-indigo-600 font-semibold flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 text-indigo-500" />
              INTEGRATIONS
            </span>
            <span>- Gemini 3.5 API</span>
            <span>- Drizzle PostgreSQL</span>
            <span>- Secure Auth Queue</span>
          </div>
        </nav>

        {/* Dynamic Tab Content with Animation */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-50/50">
          <AnimatePresence mode="wait">
            
            {/* TAB: DASHBOARD */}
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Header Welcome Card */}
                <div className="bg-indigo-950 text-white rounded-2xl p-6 relative overflow-hidden shadow-xs border border-indigo-900/40">
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-800/80 via-indigo-950 to-slate-950 opacity-90"></div>
                  <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <span className="text-indigo-300 text-[10px] font-mono font-semibold tracking-widest uppercase block mb-1">ENTERPRISE VISUALIZATION CONTROL</span>
                      <h2 className="text-2xl font-semibold tracking-tight text-white mt-1">
                        Welcome Back, {dbUser.fullName}!
                      </h2>
                      <p className="text-slate-300 text-xs mt-1.5 leading-relaxed max-w-xl font-normal opacity-90">
                        Your enterprise dashboard integrates live physical orders and complaints directly from Cloud SQL. Converse with our AI Support below for instantaneous tracking, automated refunds, and complex technical troubleshooting.
                      </p>
                    </div>
                    <button 
                      onClick={() => setActiveTab('chat')}
                      className="px-4 py-2.5 bg-white text-indigo-950 hover:bg-indigo-50 text-xs font-semibold rounded-xl flex items-center gap-2 hover:shadow-md transition-all shrink-0 cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <span>Launch AI Support</span>
                    </button>
                  </div>
                </div>

                {/* KPI Metrics Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-slate-200/80 p-5 rounded-xl shadow-xs flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 text-[10px] font-mono tracking-wider font-semibold uppercase">PHYSICAL ORDERS</span>
                      <span className="block text-2xl font-semibold text-slate-900 mt-1">{orders.length}</span>
                    </div>
                    <div className="p-3 bg-slate-50 text-slate-800 rounded-xl border border-slate-100">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200/80 p-5 rounded-xl shadow-xs flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 text-[10px] font-mono tracking-wider font-semibold uppercase">ACTIVE TICKETS / COMPLAINTS</span>
                      <span className="block text-2xl font-semibold text-slate-900 mt-1">{tickets.length}</span>
                    </div>
                    <div className="p-3 bg-slate-50 text-slate-800 rounded-xl border border-slate-100">
                      <ClipboardList className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200/80 p-5 rounded-xl shadow-xs flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 text-[10px] font-mono tracking-wider font-semibold uppercase">ESCALATED CASES</span>
                      <span className="block text-2xl font-semibold text-rose-600 mt-1">
                        {tickets.filter(t => t.status === 'Escalated').length}
                      </span>
                    </div>
                    <div className="p-3 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200/80 p-5 rounded-xl shadow-xs flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 text-[10px] font-mono tracking-wider font-semibold uppercase">RESOLVED RATE</span>
                      <span className="block text-2xl font-semibold text-emerald-600 mt-1">
                        {tickets.length > 0 ? `${Math.round((tickets.filter(t => t.status === 'Resolved').length / tickets.length) * 100)}%` : '100%'}
                      </span>
                    </div>
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                      <CheckCircle className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* Graphs Visualization Row */}
                {analytics && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Order Status Bar Chart */}
                    <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex flex-col h-80">
                      <div className="mb-4">
                        <h3 className="text-xs font-semibold text-slate-900 tracking-wide">ORDER STATUS LEDGERS</h3>
                        <p className="text-[10px] text-slate-400 font-mono">COUNT OF PHYSICAL ORDERS CLASSIFIED BY DELIVERY STATUS</p>
                      </div>
                      <div className="flex-1 min-h-0">
                        {orderChartData.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={orderChartData}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                              <XAxis dataKey="name" stroke="#64748b" fontSize={10} fontStyle="normal" />
                              <YAxis stroke="#64748b" fontSize={10} allowDecimals={false} />
                              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                              <Bar dataKey="Count" fill="#0f172a" radius={[4, 4, 0, 0]}>
                                {orderChartData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="h-full flex items-center justify-center text-xs text-slate-400 font-mono">
                            No physical orders found to graph.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Ticket Category Bar Chart */}
                    <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex flex-col h-80">
                      <div className="mb-4">
                        <h3 className="text-xs font-semibold text-slate-900 tracking-wide">SUPPORT TICKETS BY CATEGORY</h3>
                        <p className="text-[10px] text-slate-400 font-mono">COUNT OF FILED COMPLAINTS CLASSIFIED BY BUSINESS VERTICAL</p>
                      </div>
                      <div className="flex-1 min-h-0">
                        {ticketCategoryChartData.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={ticketCategoryChartData}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                              <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                              <YAxis stroke="#64748b" fontSize={10} allowDecimals={false} />
                              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                              <Bar dataKey="Tickets" fill="#475569" radius={[4, 4, 0, 0]}>
                                {ticketCategoryChartData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="h-full flex items-center justify-center text-xs text-slate-400 font-mono">
                            No corporate complaints found to graph.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Overview Seeding Instructions banner */}
                <div className="bg-indigo-50/50 border border-indigo-100/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs text-indigo-900">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
                    <span>Seeded Account loaded with physical Orders ORD-77402 & ORD-29401!</span>
                  </div>
                  <button 
                    onClick={() => triggerQuickChat("Can you check my orders and tell me their statuses?")}
                    className="px-3 py-1.5 bg-white border border-slate-200 hover:border-indigo-500 rounded-lg text-indigo-600 hover:text-indigo-700 font-semibold cursor-pointer shrink-0 transition-all shadow-xs"
                  >
                    Test AI Query
                  </button>
                </div>
              </motion.div>
            )}

            {/* TAB: CHAT AI CO-PILOT */}
            {activeTab === 'chat' && (
              <motion.div 
                key="chat"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col h-[calc(100vh-140px)]"
              >
                {/* Chat Header */}
                <div className="bg-white border-t border-x border-b border-slate-200/80 px-4 py-3 rounded-t-xl flex items-center justify-between shrink-0 shadow-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono">Support AI</span>
                  </div>
                  <button
                    onClick={handleClearChat}
                    className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 hover:border-indigo-500 rounded-lg text-slate-600 hover:text-indigo-600 font-semibold cursor-pointer shrink-0 transition-all shadow-xs text-[11px] flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Chat</span>
                  </button>
                </div>

                {/* Chat window panel */}
                <div className="flex-1 bg-white border-x border-b border-slate-200/80 overflow-y-auto p-4 md:p-6 space-y-4">
                  {chatHistory.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center max-w-lg mx-auto text-center space-y-6">
                      <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold text-2xl shadow-md">
                        Σ
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold tracking-tight text-slate-900">Support AI Assistant Active</h2>
                        <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
                          Ask about order shipping, process automated refunds, file tickets, or perform technical hardware reset checks. The agent queries Cloud SQL and matches information instantly.
                        </p>
                      </div>

                      {/* Quick Suggestions Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
                        <button 
                          onClick={() => triggerQuickChat("List all my current orders from the database.")}
                          className="p-3 border border-slate-200/80 hover:border-indigo-500 rounded-xl bg-slate-50/50 hover:bg-white text-xs transition-all cursor-pointer group"
                        >
                          <span className="font-semibold block text-slate-950 group-hover:text-indigo-600 mb-0.5">📦 List My Orders</span>
                          Retrieve real PostgreSQL order logs.
                        </button>
                        <button 
                          onClick={() => triggerQuickChat("Can you check the shipping status for order ORD-77402?")}
                          className="p-3 border border-slate-200/80 hover:border-indigo-500 rounded-xl bg-slate-50/50 hover:bg-white text-xs transition-all cursor-pointer group"
                        >
                          <span className="font-semibold block text-slate-950 group-hover:text-indigo-600 mb-0.5">🔍 Track ORD-77402</span>
                          Fetch shipping and courier status.
                        </button>
                        <button 
                          onClick={() => triggerQuickChat("I want to get a refund for order ORD-29401")}
                          className="p-3 border border-slate-200/80 hover:border-indigo-500 rounded-xl bg-slate-50/50 hover:bg-white text-xs transition-all cursor-pointer group"
                        >
                          <span className="font-semibold block text-slate-950 group-hover:text-indigo-600 mb-0.5">💰 Request Order Refund</span>
                          Initiate automated refund update in DB.
                        </button>
                        <button 
                          onClick={() => triggerQuickChat("File a support ticket for my monitor display flickering")}
                          className="p-3 border border-slate-200/80 hover:border-indigo-500 rounded-xl bg-slate-50/50 hover:bg-white text-xs transition-all cursor-pointer group"
                        >
                          <span className="font-semibold block text-slate-950 group-hover:text-indigo-600 mb-0.5">🎫 File Complaint Ticket</span>
                          Submit formal issue directly into PostgreSQL.
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {chatHistory.map((msg, idx) => (
                        <div 
                          key={idx}
                          className={`flex gap-3.5 max-w-3xl ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                        >
                          {/* Avatar */}
                          <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center font-bold text-xs shadow-xs ${msg.role === 'user' ? 'bg-slate-200 text-slate-800' : 'bg-indigo-600 text-white'}`}>
                            {msg.role === 'user' ? 'U' : 'Σ'}
                          </div>

                          {/* Message bubble */}
                          <div className={`p-4 rounded-2xl text-xs leading-relaxed space-y-2 shadow-xs ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-slate-100/90 text-slate-800 rounded-tl-none border border-slate-200/50'}`}>
                            <div className="markdown-body text-xs prose prose-slate">
                              <Markdown>{msg.parts[0].text}</Markdown>
                            </div>

                            {/* Tool Execution Logs */}
                            {msg.toolCalls && msg.toolCalls.length > 0 && (
                              <div className="mt-3.5 p-3 bg-indigo-50/40 border border-indigo-100/50 rounded-xl flex flex-col gap-1.5 font-mono text-[10px] text-indigo-950/80">
                                <span className="text-indigo-900 font-bold flex items-center gap-1">
                                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                                  AI REASONING TOOL INVOKED
                                </span>
                                {msg.toolCalls.map((tc, tcIdx) => (
                                  <div key={tcIdx} className="flex flex-col gap-0.5 border-t border-slate-100 pt-1.5 first:border-0 first:pt-0">
                                    <div className="flex items-center gap-1">
                                      <span className="text-slate-900 font-medium">Function:</span>
                                      <span className="text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded-md font-mono">{tc.name}()</span>
                                    </div>
                                    {tc.args && Object.keys(tc.args).length > 0 && (
                                      <div className="flex items-start gap-1">
                                        <span className="text-slate-950 font-medium">Arguments:</span>
                                        <span className="text-slate-600 break-all">{JSON.stringify(tc.args)}</span>
                                      </div>
                                    )}
                                    <div className="flex items-start gap-1">
                                      <span className="text-emerald-700 font-medium flex items-center gap-0.5">
                                        <CheckCircle className="w-3 h-3 text-emerald-600" /> Output:
                                      </span>
                                      <span className="text-slate-600">{tc.result}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}

                      {/* Typing indicator */}
                      {chatLoading && (
                        <div className="flex gap-3.5 mr-auto">
                          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                            Σ
                          </div>
                          <div className="bg-slate-100 border border-slate-200/50 p-4 rounded-2xl rounded-tl-none flex items-center gap-2 text-xs text-slate-500">
                            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                            <span>Co-pilot query executing...</span>
                          </div>
                        </div>
                      )}

                      <div ref={chatEndRef} />
                    </div>
                  )}
                </div>

                {/* Input box form */}
                <form 
                  onSubmit={handleSendMessage}
                  className="bg-white border-x border-b border-slate-200/80 p-3.5 flex gap-2 rounded-b-xl shrink-0 shadow-sm"
                >
                  <input 
                    type="text"
                    disabled={chatLoading}
                    placeholder="Type a support request (e.g. 'Track my order' or 'File a technical support ticket')..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none text-slate-800 text-xs px-4 py-2.5 rounded-xl transition-all disabled:opacity-65"
                  />
                  <button 
                    type="submit"
                    disabled={chatLoading || !chatInput.trim()}
                    className="px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 text-white disabled:text-slate-400 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>
              </motion.div>
            )}

            {/* TAB: MY ORDERS */}
            {activeTab === 'orders' && (
              <motion.div 
                key="orders"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight text-slate-900">Your Corporate Order Ledgers</h2>
                    <p className="text-xs text-slate-500 mt-1">Real-time physical equipment shipments tracked in Cloud SQL database.</p>
                  </div>
                  <button 
                    onClick={() => triggerQuickChat("Can you list all my current orders from the database?")}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Query AI Orders</span>
                  </button>
                </div>

                {/* Search & Filter bar */}
                <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input 
                      ref={orderSearchInputRef}
                      type="text"
                      placeholder="Search order ID, product name, tracking number..."
                      value={orderSearchTerm}
                      onChange={(e) => setOrderSearchTerm(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none text-slate-800 text-xs pl-9 pr-4 py-2.5 rounded-xl transition-all"
                    />
                  </div>
                  
                  <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                    <span className="text-slate-400 font-mono text-[10px] uppercase font-bold hidden sm:inline">Status Filter:</span>
                    <select 
                      value={orderStatusFilter}
                      onChange={(e) => setOrderStatusFilter(e.target.value)}
                      className="bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none text-slate-800 text-xs px-3 py-2 rounded-xl transition-all"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Processing">Processing</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                      <option value="Pending">Pending</option>
                      <option value="Refunded">Refunded</option>
                    </select>

                    {(orderSearchTerm || orderStatusFilter !== 'All') && (
                      <button 
                        onClick={() => {
                          setOrderSearchTerm('');
                          setOrderStatusFilter('All');
                        }}
                        className="px-3 py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-[10px] font-bold font-mono transition-all uppercase cursor-pointer"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                </div>

                {orders.length === 0 ? (
                  <div className="bg-white border border-slate-200/80 rounded-xl p-12 text-center max-w-md mx-auto space-y-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 mx-auto">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">No physical orders found</h3>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">There are currently no active shipping invoices under your registered user profile.</p>
                    </div>
                  </div>
                ) : (() => {
                  const filteredOrders = orders.filter((ord) => {
                    const matchesSearch = ord.orderId.toLowerCase().includes(orderSearchTerm.toLowerCase()) || 
                      ord.productName.toLowerCase().includes(orderSearchTerm.toLowerCase()) ||
                      (ord.trackingNumber && ord.trackingNumber.toLowerCase().includes(orderSearchTerm.toLowerCase()));
                    const matchesStatus = orderStatusFilter === 'All' || ord.orderStatus === orderStatusFilter;
                    return matchesSearch && matchesStatus;
                  });

                  if (filteredOrders.length === 0) {
                    return (
                      <div className="bg-white border border-slate-200/80 rounded-xl p-12 text-center max-w-md mx-auto space-y-3">
                        <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 mx-auto">
                          <Filter className="w-5 h-5" />
                        </div>
                        <h3 className="font-semibold text-slate-900 text-sm">No matching orders found</h3>
                        <p className="text-xs text-slate-500 leading-relaxed">No orders matched your active search term or status filters.</p>
                        <button 
                          onClick={() => {
                            setOrderSearchTerm('');
                            setOrderStatusFilter('All');
                          }}
                          className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-100 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                        >
                          Reset Filters
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="bg-white border border-slate-200/80 rounded-xl shadow-xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono tracking-wider text-[10px]">
                              <th className="py-3 px-4">ORDER ID</th>
                              <th className="py-3 px-4">PRODUCT EQUIPMENT</th>
                              <th className="py-3 px-4">STATUS</th>
                              <th className="py-3 px-4">TRACKING NO.</th>
                              <th className="py-3 px-4">CREATED DATE</th>
                              <th className="py-3 px-4 text-right">LEDGER ACTIONS</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredOrders.map((ord) => (
                              <tr key={ord.id} className="hover:bg-slate-50/50 transition-all">
                                <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">{ord.orderId}</td>
                                <td className="py-3.5 px-4 font-medium text-slate-700">{ord.productName}</td>
                                <td className="py-3.5 px-4">
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-medium ${
                                    ord.orderStatus === 'Delivered' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' :
                                    ord.orderStatus === 'Shipped' ? 'bg-sky-50 border-sky-100 text-sky-700' :
                                    ord.orderStatus === 'Refunded' ? 'bg-indigo-50 border-indigo-100 text-indigo-700' :
                                    ord.orderStatus === 'Cancelled' ? 'bg-rose-50 border-rose-100 text-rose-700' :
                                    ord.orderStatus === 'Pending' ? 'bg-slate-50 border-slate-200 text-slate-600' :
                                    'bg-amber-50 border-amber-100 text-amber-700'
                                  }`}>
                                    {ord.orderStatus === 'Delivered' && <CheckCircle className="w-3.5 h-3.5" />}
                                    {ord.orderStatus === 'Shipped' && <Truck className="w-3.5 h-3.5" />}
                                    {ord.orderStatus === 'Refunded' && <RotateCcw className="w-3.5 h-3.5" />}
                                    {ord.orderStatus === 'Processing' && <Clock className="w-3.5 h-3.5" />}
                                    {ord.orderStatus === 'Cancelled' && <AlertCircle className="w-3.5 h-3.5" />}
                                    {ord.orderStatus === 'Pending' && <Clock className="w-3.5 h-3.5" />}
                                    {ord.orderStatus}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 font-mono text-slate-500">{ord.trackingNumber || 'PENDING'}</td>
                                <td className="py-3.5 px-4 text-slate-400">{new Date(ord.createdAt).toLocaleDateString()}</td>
                                <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                                  <button 
                                    onClick={() => triggerQuickChat(`Check shipping tracking for order ${ord.orderId}`)}
                                    className="px-2.5 py-1 text-[10px] border border-slate-200 hover:border-indigo-600 hover:text-indigo-600 bg-white text-slate-700 rounded-lg font-semibold transition-all cursor-pointer"
                                  >
                                    Track
                                  </button>
                                  {ord.orderStatus !== 'Refunded' && (
                                    <button 
                                      onClick={() => triggerQuickChat(`I want to request a refund for order ${ord.orderId}`)}
                                      className="px-2.5 py-1 text-[10px] bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-all cursor-pointer"
                                    >
                                      Refund
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}
              </motion.div>
            )}

            {/* TAB: COMPLAINTS & SUPPORT TICKETS */}
            {activeTab === 'tickets' && (
              <motion.div 
                key="tickets"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight text-slate-900">Complaints & Tickets Database</h2>
                    <p className="text-xs text-slate-500 mt-1">Submit technical reports, billing questions, or formal customer complaints.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Form: Create new ticket */}
                  <div className="lg:col-span-1 bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex flex-col justify-between h-fit">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900 tracking-wide mb-4">FILE NEW TICKET</h3>
                      
                      {ticketSuccess && (
                        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs rounded-xl flex gap-1.5 items-start">
                          <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{ticketSuccess}</span>
                        </div>
                      )}
                      {ticketError && (
                        <div className="mb-4 p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl flex gap-1.5 items-start">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{ticketError}</span>
                        </div>
                      )}

                      <form onSubmit={handleCreateTicket} className="space-y-3.5">
                        <div>
                          <label className="block text-[10px] font-mono tracking-wider font-semibold text-slate-500 mb-1">TICKET TITLE</label>
                          <input 
                            type="text"
                            required
                            placeholder="e.g. Broken keyboard keys"
                            value={ticketTitle}
                            onChange={(e) => setTicketTitle(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none text-slate-800 text-xs px-3 py-2 rounded-lg transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono tracking-wider font-semibold text-slate-500 mb-1">CLASSIFICATION CATEGORY</label>
                          <select 
                            value={ticketCategory}
                            onChange={(e) => setTicketCategory(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none text-slate-800 text-xs px-2.5 py-2 rounded-lg transition-all"
                          >
                            <option value="Billing">Billing</option>
                            <option value="Orders">Orders</option>
                            <option value="Technical Issue">Technical Issue</option>
                            <option value="Refund">Refund</option>
                            <option value="Login">Login</option>
                            <option value="Shipping">Shipping</option>
                            <option value="Complaint">Complaint</option>
                            <option value="General">General</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono tracking-wider font-semibold text-slate-500 mb-1">PRIORITY</label>
                          <select 
                            value={ticketPriority}
                            onChange={(e) => setTicketPriority(e.target.value as any)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none text-slate-800 text-xs px-2.5 py-2 rounded-lg transition-all"
                          >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono tracking-wider font-semibold text-slate-500 mb-1">DESCRIPTION OF PROBLEM</label>
                          <textarea 
                            rows={4}
                            required
                            placeholder="Describe your issue in detail..."
                            value={ticketDescription}
                            onChange={(e) => setTicketDescription(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none text-slate-800 text-xs px-3 py-2 rounded-lg transition-all resize-none"
                          />
                        </div>

                        <button 
                          type="submit"
                          disabled={ticketLoading}
                          className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                        >
                          {ticketLoading ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Submitting...</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-4 h-4" />
                              <span>Submit Ticket</span>
                            </>
                          )}
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Right Table: Active tickets list */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-slate-900 tracking-wide font-mono">
                        {ticketCategoryFilter === 'All' ? 'ACTIVE TICKETS LEDGER' : `${ticketCategoryFilter.toUpperCase()} TICKETS LEDGER`}
                      </h3>
                      {ticketCategoryFilter !== 'All' && (
                        <button 
                          onClick={() => setTicketCategoryFilter('All')}
                          className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer font-mono"
                        >
                          <Filter className="w-3 h-3" /> SHOW ALL TICKETS
                        </button>
                      )}
                    </div>

                    {(() => {
                      const filteredTickets = tickets.filter((t) => {
                        if (ticketCategoryFilter === 'All') return true;
                        return t.category.toLowerCase() === ticketCategoryFilter.toLowerCase();
                      });

                      if (filteredTickets.length === 0) {
                        return (
                          <div className="bg-white border border-slate-200/80 rounded-xl p-12 text-center space-y-4">
                            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 mx-auto">
                              <ClipboardList className="w-6 h-6" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-slate-900">No tickets found</h4>
                              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                {ticketCategoryFilter === 'All' 
                                  ? "You haven't filed any complaints or active support cases in the PostgreSQL database."
                                  : `There are currently no active support tickets filed under the "${ticketCategoryFilter}" category.`}
                              </p>
                              {ticketCategoryFilter !== 'All' && (
                                <button 
                                  onClick={() => setTicketCategoryFilter('All')}
                                  className="mt-3 px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-100 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                                >
                                  View All Categories
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="bg-white border border-slate-200/80 rounded-xl shadow-xs overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono tracking-wider text-[10px]">
                                  <th className="py-3 px-4">TICKET ID</th>
                                  <th className="py-3 px-4">TITLE</th>
                                  <th className="py-3 px-4">CATEGORY</th>
                                  <th className="py-3 px-4">PRIORITY</th>
                                  <th className="py-3 px-4">STATUS</th>
                                  <th className="py-3 px-4">DATE</th>
                                  <th className="py-3 px-4 text-right">ACTIONS</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {filteredTickets.map((t) => {
                                  const formattedId = `TKT${String(t.id).padStart(3, '0')}`;
                                  return (
                                    <tr key={t.id} className="hover:bg-slate-50/50 transition-all">
                                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{formattedId}</td>
                                      <td className="py-3.5 px-4">
                                        <div className="font-medium text-slate-800">{t.title}</div>
                                        <div className="text-[10px] text-slate-400 max-w-xs truncate" title={t.description}>
                                          {t.description}
                                        </div>
                                      </td>
                                      <td className="py-3.5 px-4">
                                        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                                          t.category === 'Billing' ? 'bg-sky-50 border-sky-100 text-sky-700' :
                                          t.category === 'Orders' ? 'bg-amber-50 border-amber-100 text-amber-700' :
                                          t.category === 'Technical Issue' ? 'bg-indigo-50 border-indigo-100 text-indigo-700' :
                                          t.category === 'Refund' ? 'bg-rose-50 border-rose-100 text-rose-700' :
                                          t.category === 'Login' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' :
                                          t.category === 'Shipping' ? 'bg-blue-50 border-blue-100 text-blue-700' :
                                          t.category === 'Complaint' ? 'bg-amber-50 border-amber-100 text-amber-700' :
                                          'bg-slate-50 border-slate-100 text-slate-700'
                                        }`}>
                                          {t.category}
                                        </span>
                                      </td>
                                      <td className="py-3.5 px-4">
                                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                                          t.priority === 'High' ? 'bg-rose-50 border-rose-100 text-rose-700' :
                                          t.priority === 'Medium' ? 'bg-amber-50 border-amber-100 text-amber-700' :
                                          'bg-slate-50 border-slate-150 text-slate-600'
                                        }`}>
                                          {t.priority || 'Medium'}
                                        </span>
                                      </td>
                                      <td className="py-3.5 px-4">
                                        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                                          t.status === 'Resolved' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' :
                                          t.status === 'Escalated' ? 'bg-rose-50 border-rose-100 text-rose-700' :
                                          'bg-slate-100 border-slate-200 text-slate-700'
                                        }`}>
                                          {t.status}
                                        </span>
                                      </td>
                                      <td className="py-3.5 px-4 text-slate-400 font-mono">
                                        {new Date(t.createdAt).toLocaleDateString()}
                                      </td>
                                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                        <button 
                                          onClick={() => triggerQuickChat(`Check status of support ticket ${formattedId} named "${t.title}"`)}
                                          className="px-2.5 py-1 text-[10px] border border-slate-200 hover:border-indigo-600 hover:text-indigo-600 bg-white text-slate-700 rounded-lg font-semibold transition-all cursor-pointer shadow-xs"
                                        >
                                          Consult AI
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
