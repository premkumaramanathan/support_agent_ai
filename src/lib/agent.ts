import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';
import { getOrderDetails, getUserOrders, updateOrderStatus, createTicket, getUserTickets } from '../db/repo.ts';

// Initialize Gemini SDK with User-Agent telemetry header as required
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Definition of corporate knowledge base policies (RAG)
const KNOWLEDGE_BASE = [
  {
    category: 'Refund Policy',
    keywords: ['refund', 'return', 'cancel', 'money back'],
    content: 'Our corporate refund policy allows customers to request a full refund within 30 days of delivery. Items must be in their original packaging and unused. Defective items are eligible for free replacement. Once processed, refunds take 5-7 business days to credit back to the original payment method.',
  },
  {
    category: 'Shipping & Delivery',
    keywords: ['shipping', 'delivery', 'shipped', 'arrive', 'tracking', 'time'],
    content: 'Standard shipping takes 3-5 business days inside the continental US. Express shipping is available for 1-2 business days. Tracking numbers are updated in the system within 24 hours of order confirmation. If an order status is "Shipped", it is currently in transit with the courier.',
  },
  {
    category: 'Billing & Payment',
    keywords: ['billing', 'payment', 'charge', 'invoice', 'credit card', 'paypal', 'price'],
    content: 'We accept all major credit cards (Visa, Mastercard, AMEX), PayPal, and Apple Pay. Charges will appear as "ENTERPRISE_SUPPORT_CORP" on statements. For enterprise net-30 billing accounts, please contact billing@enterprise.com.',
  },
  {
    category: 'Technical Support - Mechanical Keyboard',
    keywords: ['keyboard', 'rgb', 'keys', 'lights', 'mechanical', 'cherry', 'flicker'],
    content: 'For Premium Mechanical Keyboards experiencing connection or lighting issues: 1. Try a different USB-C port (avoid USB hubs). 2. Press and hold Fn + Esc for 5 seconds to perform a factory hardware reset. 3. Download the latest corporate firmware mapper from our drivers portal.',
  },
  {
    category: 'Technical Support - ANC Headphones',
    keywords: ['headphones', 'bluetooth', 'pairing', 'anc', 'noise cancelling', 'sound'],
    content: 'For Active Noise Cancelling Headphones: 1. To pair via Bluetooth, hold the power button for 5 seconds while powered off until the LED flashes red and blue. 2. To cycle through ANC modes, double-tap the left ear cup touch sensor.',
  },
  {
    category: 'Technical Support - Curved Monitor',
    keywords: ['monitor', 'flicker', 'display', 'curved', 'screen', 'resolution', 'refresh'],
    content: 'For Curved Gaming Monitors: 1. Ensure you are using the included premium DisplayPort 1.4 cable. 2. Verify your graphics driver refresh rate matches 144Hz. 3. Flickering is usually caused by G-Sync/FreeSync mismatches; toggle Adaptive Sync in the monitor OSD menu to fix.',
  },
];

// Search tool for knowledge base
function searchKnowledgeBase(query: string): string {
  const normalized = query.toLowerCase();
  const matches = KNOWLEDGE_BASE.filter(
    (item) =>
      item.category.toLowerCase().includes(normalized) ||
      item.keywords.some((kw) => normalized.includes(kw))
  );

  if (matches.length === 0) {
    return 'No direct corporate policy matches. Here is our general guideline: "We strive to resolve all inquiries within 24 hours. For customized issues, escalate the case to a human support lead."';
  }

  return matches.map((m) => `[${m.category}]: ${m.content}`).join('\n\n');
}

// ----------------------------------------------------
// Tool Declarations for Gemini
// ----------------------------------------------------

const listOrdersTool: FunctionDeclaration = {
  name: 'listOrders',
  description: 'List all orders associated with the currently logged-in customer.',
  parameters: {
    type: Type.OBJECT,
    properties: {},
  },
};

const trackOrderTool: FunctionDeclaration = {
  name: 'trackOrder',
  description: 'Retrieve tracking details and shipping status for a specific order by its orderId.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      orderId: {
        type: Type.STRING,
        description: 'The unique order ID, e.g., "ORD-77402".',
      },
    },
    required: ['orderId'],
  },
};

const requestRefundTool: FunctionDeclaration = {
  name: 'requestRefund',
  description: 'Process a refund request for an order. Refund is automatically approved if the order is not already refunded.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      orderId: {
        type: Type.STRING,
        description: 'The unique order ID to refund, e.g., "ORD-77402".',
      },
    },
    required: ['orderId'],
  },
};

const createSupportTicketTool: FunctionDeclaration = {
  name: 'createSupportTicket',
  description: 'Create a support ticket, file a formal complaint, billing support request, or technical support ticket in the database.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: {
        type: Type.STRING,
        description: 'A brief title of the ticket (e.g. "Keyboard RGB LED not working").',
      },
      description: {
        type: Type.STRING,
        description: 'Detailed description of the customer complaint or technical issue.',
      },
      category: {
        type: Type.STRING,
        description: 'The classification category of the issue.',
        enum: ['Billing', 'Orders', 'Technical Issue', 'Refund', 'Login', 'Shipping', 'Complaint', 'General'],
      },
      priority: {
        type: Type.STRING,
        description: 'The priority of the ticket.',
        enum: ['Low', 'Medium', 'High'],
      },
    },
    required: ['title', 'description', 'category'],
  },
};

const searchKnowledgeBaseTool: FunctionDeclaration = {
  name: 'searchKnowledgeBase',
  description: 'Search the enterprise corporate support knowledge base for refund policies, shipping times, or technical guides.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: 'Search keywords, e.g., "refund", "keyboard hardware reset", "shipping duration".',
      },
    },
    required: ['query'],
  },
};

const escalateToHumanTool: FunctionDeclaration = {
  name: 'escalateToHuman',
  description: 'Escalate the customer ticket to a live human supervisor immediately when requested or when an issue is too complex.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      reason: {
        type: Type.STRING,
        description: 'The reason for escalation to human staff.',
      },
    },
    required: ['reason'],
  },
};

// ----------------------------------------------------
// Main Agent Chat Execution Function
// ----------------------------------------------------

export interface ChatMessage {
  role: 'user' | 'model';
  parts: { text: string }[];
}

export async function executeAgentTurn(
  userId: number,
  userEmail: string,
  history: ChatMessage[],
  newMessage: string
) {
  try {
    const systemInstruction = `You are a Senior Support AI Customer Support Agent for "Enterprise Support Corp".
You assist authorized employees and clients with:
1. Intent Detection & Automated Classification.
2. Conversation Memory tracking.
3. RAG Knowledge Base searches for company policies.
4. Tool Calling (Order Tracking, Refund Processing, Complaint Tickets, Billing Support, Technical Support).
5. Generation of professional resolution emails.
6. Seamless Human Escalation when the customer demands a supervisor or details are complex.

IMPORTANT CONSTRAINTS:
- You must always welcome the customer by name if known.
- Be professional, polite, and concise. Do not guess or make up order numbers or tracking details. ALWAYS retrieve them from the database via your tools!
- If the customer asks about an order or wants to process a refund, always list or search their orders first.
- If a customer registers a technical problem or formal complaint, file a support ticket via 'createSupportTicket'.
- Do not expose database connection details or SQL schemas in your conversations. Speak like a friendly corporate support executive.`;

    // Construct the contents including history and the new message
    const contents = [
      ...history.map((msg) => ({
        role: msg.role,
        parts: msg.parts,
      })),
      {
        role: 'user',
        parts: [{ text: newMessage }],
      },
    ];

    // Call the Gemini model with tool declarations
    let response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents,
      config: {
        systemInstruction,
        tools: [
          {
            functionDeclarations: [
              listOrdersTool,
              trackOrderTool,
              requestRefundTool,
              createSupportTicketTool,
              searchKnowledgeBaseTool,
              escalateToHumanTool,
            ],
          },
        ],
      },
    });

    let parts = response.candidates?.[0]?.content?.parts || [];
    let textResult = response.text || '';
    let toolCallsTriggered: any[] = [];

    // Process function/tool calls in a loop (up to 3 reasoning steps)
    let loopCount = 0;
    while (response.functionCalls && response.functionCalls.length > 0 && loopCount < 3) {
      loopCount++;
      const resultsParts: any[] = [];

      for (const call of response.functionCalls) {
        const { name, args, id } = call as any;
        let functionResponseData: any = {};

        try {
          if (name === 'listOrders') {
            const ordersList = await getUserOrders(userId);
            functionResponseData = { success: true, orders: ordersList };
            toolCallsTriggered.push({ name, args, result: `${ordersList.length} orders retrieved.` });
          } else if (name === 'trackOrder') {
            const orderId = (args as any).orderId;
            const order = await getOrderDetails(orderId);
            if (!order || order.userId !== userId) {
              functionResponseData = { success: false, error: 'Order not found or access denied.' };
            } else {
              functionResponseData = { success: true, order };
            }
            toolCallsTriggered.push({ name, args, result: order ? `Order ${orderId} found (${order.orderStatus}).` : 'Not found.' });
          } else if (name === 'requestRefund') {
            const orderId = (args as any).orderId;
            const order = await getOrderDetails(orderId);
            if (!order || order.userId !== userId) {
              functionResponseData = { success: false, error: 'Order not found or access denied.' };
            } else if (order.orderStatus === 'Refunded') {
              functionResponseData = { success: false, error: 'This order is already refunded.' };
            } else {
              const updated = await updateOrderStatus(orderId, 'Refunded');
              functionResponseData = { success: true, order: updated, message: 'Refund was approved and successfully processed!' };
            }
            toolCallsTriggered.push({ name, args, result: order ? `Refund processed for ${orderId}.` : 'Failed.' });
          } else if (name === 'createSupportTicket') {
            const { title, description, category, priority } = args as any;
            const ticket = await createTicket(userId, title, description, category, 'Open', priority || 'Medium');
            functionResponseData = { success: true, ticket };
            toolCallsTriggered.push({ name, args, result: `Support ticket #${ticket.id} opened.` });
          } else if (name === 'searchKnowledgeBase') {
            const query = (args as any).query;
            const kbResult = searchKnowledgeBase(query);
            functionResponseData = { success: true, result: kbResult };
            toolCallsTriggered.push({ name, args, result: `Knowledge base searched for: ${query}` });
          } else if (name === 'escalateToHuman') {
            const reason = (args as any).reason;
            const ticket = await createTicket(userId, 'Human Escalation Requested', `Escalated reason: ${reason}`, 'General', 'Escalated');
            functionResponseData = {
              success: true,
              message: 'Transferred session to live human supervisor queue. Ticket created.',
              ticketId: ticket.id,
            };
            toolCallsTriggered.push({ name, args, result: `Escalated to human supervisor.` });
          }
        } catch (toolErr: any) {
          console.error(`Error executing tool ${name}:`, toolErr);
          functionResponseData = { success: false, error: toolErr.message };
        }

        resultsParts.push({
          functionResponse: {
            name,
            response: functionResponseData,
            id,
          },
        });
      }

      // Feed tool execution results back to the model
      const updatedContents = [
        ...contents,
        {
          role: 'model',
          parts: parts,
        },
        {
          role: 'user',
          parts: resultsParts,
        },
      ];

      response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: updatedContents,
        config: {
          systemInstruction,
          tools: [
            {
              functionDeclarations: [
                listOrdersTool,
                trackOrderTool,
                requestRefundTool,
                createSupportTicketTool,
                searchKnowledgeBaseTool,
                escalateToHumanTool,
              ],
            },
          ],
        },
      });

      parts = response.candidates?.[0]?.content?.parts || [];
      textResult = response.text || '';
    }

    return {
      text: textResult,
      toolCalls: toolCallsTriggered,
    };
  } catch (error) {
    console.error('executeAgentTurn failed:', error);
    throw new Error('AI agent turn failed. Please try again.', { cause: error });
  }
}
