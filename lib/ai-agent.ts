import fs from 'node:fs/promises';
import path from 'node:path';
import {
  Content,
  FunctionDeclaration,
  GoogleGenAI,
  Part,
  Type,
  createPartFromFunctionResponse,
} from '@google/genai';
import { db } from '@/lib/db';
import {
  AgentChatTurn,
  AgentHighlight,
  AgentInventoryItem,
  AgentProposedAction,
  AgentResponsePayload,
  CopilotTransactionSummary,
} from './agent-types';
import { findBestCatalogMatch, runLocalInventoryAgent } from './agent-fallback';

const MAX_TOOL_STEPS = 5;
const TOOL_TIMEOUT_MS = 5000;
const PRIMARY_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

let cachedSystemPrompt: string | null = null;

const FALLBACK_SYSTEM_PROMPT = `You are TalkStock AI Assistant for retail shopkeepers.
Use your tools to search inventory, check low stock, inspect recent transactions, and propose confirmed stock updates.
Never invent prices or stock counts, never expose another user's data, never mutate stock without user confirmation, and format responses in clean Markdown using INR (₹).`;

async function loadSystemPrompt(): Promise<string> {
  if (cachedSystemPrompt) return cachedSystemPrompt;
  try {
    const promptPath = path.join(process.cwd(), 'agent', 'system-prompt.txt');
    const content = await fs.readFile(promptPath, 'utf8');
    if (content.trim().length > 0) {
      cachedSystemPrompt = content.trim();
      return cachedSystemPrompt;
    }
  } catch {
    // Graceful fallback if filesystem trace excludes txt in edge tests
  }
  return FALLBACK_SYSTEM_PROMPT;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Tool "${label}" timed out after ${ms}ms`));
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const agentTools: FunctionDeclaration[] = [
  {
    name: 'search_inventory',
    description:
      "Search the current user's active inventory catalog by product name or category. Returns current stock, unit, price in INR, line value, and low-stock status.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Optional search term matching product name or supplier. Leave empty to list all items.',
        },
        category: {
          type: Type.STRING,
          description: 'Optional category filter (e.g., Grains, Dairy, Pulses).',
        },
      },
    },
  },
  {
    name: 'get_low_stock_summary',
    description:
      "Retrieve all inventory items for the current user that are at or below their reorder threshold, along with deficits and estimated replenishment costs.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        thresholdOverride: {
          type: Type.NUMBER,
          description: 'Optional custom stock threshold override.',
        },
      },
    },
  },
  {
    name: 'get_recent_transactions',
    description:
      "Read recent inventory transactions (sales, restocks, adjustments) strictly scoped to the current user's store.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        limit: {
          type: Type.NUMBER,
          description: 'Max number of transactions to return (1-30). Default 15.',
        },
        productName: {
          type: Type.STRING,
          description: 'Optional product name filter.',
        },
      },
    },
  },
  {
    name: 'propose_inventory_action',
    description:
      'Stage an inventory change (ADJUST_STOCK, EDIT_ITEM, or CREATE_ITEM) for Human-in-the-Loop confirmation. Does NOT mutate inventory immediately.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        actionType: {
          type: Type.STRING,
          enum: ['ADJUST_STOCK', 'EDIT_ITEM', 'CREATE_ITEM'],
        },
        productId: {
          type: Type.STRING,
          description: 'Exact catalog item id for ADJUST_STOCK or EDIT_ITEM.',
        },
        productName: {
          type: Type.STRING,
          description: 'Exact product name.',
        },
        direction: {
          type: Type.STRING,
          enum: ['SALE', 'RESTOCK'],
        },
        quantity: {
          type: Type.NUMBER,
          description: 'Positive quantity for ADJUST_STOCK.',
        },
        newName: { type: Type.STRING },
        newPrice: { type: Type.NUMBER },
        newStock: { type: Type.NUMBER },
        newThreshold: { type: Type.NUMBER },
        newCategory: { type: Type.STRING },
        category: {
          type: Type.STRING,
          description:
            'Accurate category for CREATE_ITEM (Packaging, Grains, Oils, Dairy, Beverages, Bakery, Care, Spices, or General).',
        },
        stockCount: {
          type: Type.NUMBER,
          description:
            'Exact initial stock/order quantity for CREATE_ITEM (e.g., 50). Always pass this when the user mentions a quantity.',
        },
        unitPrice: {
          type: Type.NUMBER,
          description: 'Must be explicitly supplied by the user (> 0) for CREATE_ITEM.',
        },
        unit: { type: Type.STRING },
        supplier: { type: Type.STRING },
      },
      required: ['actionType'],
    },
  },
];

interface ToolExecutionContext {
  ownerId?: string;
  catalog: AgentInventoryItem[];
  recentTransactions: CopilotTransactionSummary[];
  proposedActions: AgentProposedAction[];
  highlights: AgentHighlight[];
}

async function executeAgentTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolExecutionContext
): Promise<Record<string, unknown>> {
  if (name === 'search_inventory') {
    const query = typeof args.query === 'string' ? args.query.trim().toLowerCase() : '';
    const category =
      typeof args.category === 'string' ? args.category.trim().toLowerCase() : '';

    // Always prefer live tenant-scoped Prisma data when ownerId is authenticated
    let sourceCatalog = ctx.catalog;
    if (ctx.ownerId) {
      const dbProducts = await db.product.findMany({
        where: {
          ownerId: ctx.ownerId,
          deletedAt: null,
          ...(query ? { name: { contains: query, mode: 'insensitive' } } : {}),
          ...(category ? { category: { equals: category, mode: 'insensitive' } } : {}),
        },
        select: {
          id: true,
          name: true,
          category: true,
          currentStock: true,
          unit: true,
          pricePerUnit: true,
        },
        orderBy: { name: 'asc' },
        take: 100,
      });
      sourceCatalog = dbProducts.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        stockCount: Number(p.currentStock),
        reorderThreshold: 10,
        unitPrice: Number(p.pricePerUnit),
        unit: p.unit,
      }));
    }

    const filtered = sourceCatalog.filter((item) => {
      const matchQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.supplier || '').toLowerCase().includes(query);
      const matchCat = !category || item.category.toLowerCase().includes(category);
      return matchQuery && matchCat;
    });

    const totalValue = filtered.reduce(
      (sum, item) => sum + item.stockCount * item.unitPrice,
      0
    );

    return {
      count: filtered.length,
      totalValueINR: Number(totalValue.toFixed(2)),
      items: filtered.map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category,
        stockCount: item.stockCount,
        unit: item.unit || 'units',
        reorderThreshold: item.reorderThreshold,
        unitPriceINR: item.unitPrice,
        lineValueINR: Number((item.stockCount * item.unitPrice).toFixed(2)),
        supplier: item.supplier || 'Direct Vendor',
        isLowStock: item.stockCount <= item.reorderThreshold,
      })),
    };
  }

  if (name === 'get_low_stock_summary') {
    const override =
      typeof args.thresholdOverride === 'number' &&
      Number.isFinite(args.thresholdOverride) &&
      args.thresholdOverride >= 0
        ? args.thresholdOverride
        : null;

    const lowItems = ctx.catalog.filter(
      (item) => item.stockCount <= (override ?? item.reorderThreshold)
    );

    return {
      lowStockCount: lowItems.length,
      items: lowItems.map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category,
        stockCount: item.stockCount,
        reorderThreshold: override ?? item.reorderThreshold,
        unitPriceINR: item.unitPrice,
        supplier: item.supplier || 'Direct Vendor',
      })),
    };
  }

  if (name === 'get_recent_transactions') {
    const limitRaw = typeof args.limit === 'number' ? Math.round(args.limit) : 15;
    const limit = Math.max(1, Math.min(30, limitRaw));
    const productFilter =
      typeof args.productName === 'string' ? args.productName.trim().toLowerCase() : '';

    let txs = ctx.recentTransactions;
    if (ctx.ownerId) {
      const dbLogs = await db.transactionLog.findMany({
        where: {
          product: {
            ownerId: ctx.ownerId,
            ...(productFilter
              ? { name: { contains: productFilter, mode: 'insensitive' } }
              : {}),
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        select: {
          productId: true,
          actionType: true,
          quantityChanged: true,
          rawTranscript: true,
          createdAt: true,
          product: { select: { name: true, unit: true } },
        },
      });
      txs = dbLogs.map((l) => ({
        productId: l.productId,
        productName: l.product.name,
        actionType: l.actionType,
        quantityChanged: Number(l.quantityChanged),
        unit: l.product.unit,
        rawTranscript: l.rawTranscript,
        createdAt: l.createdAt.toISOString(),
      }));
    } else if (productFilter) {
      txs = txs.filter((t) => t.productName.toLowerCase().includes(productFilter));
    }

    return {
      count: txs.slice(0, limit).length,
      transactions: txs.slice(0, limit),
    };
  }

  if (name === 'propose_inventory_action') {
    const actionType = String(args.actionType || '');
    const seq = ctx.proposedActions.length + 1;

    if (actionType === 'ADJUST_STOCK') {
      const prodId = typeof args.productId === 'string' ? args.productId : '';
      const prodName = typeof args.productName === 'string' ? args.productName : '';
      const direction = args.direction === 'SALE' || args.direction === 'RESTOCK' ? args.direction : null;
      const quantity = typeof args.quantity === 'number' && Number.isFinite(args.quantity) && args.quantity > 0 ? args.quantity : null;

      const match =
        (prodId ? ctx.catalog.find((c) => c.id === prodId) : undefined) ??
        (prodName
          ? ctx.catalog.find((c) => c.name.toLowerCase() === prodName.toLowerCase()) ??
            findBestCatalogMatch(prodName, ctx.catalog)
          : undefined);

      if (!match || !direction || !quantity) {
        return {
          accepted: false,
          reason:
            'Product not found in active catalog or missing valid direction/quantity. If this is a new item or variant, ask for the unit price before creating it.',
        };
      }

      const projectedStock =
        direction === 'SALE'
          ? Math.max(0, Number((match.stockCount - quantity).toFixed(3)))
          : Number((match.stockCount + quantity).toFixed(3));

      ctx.proposedActions.push({
        id: `tool-act-${Date.now()}-${seq}`,
        type: 'ADJUST_STOCK',
        productId: match.id,
        productName: match.name,
        direction,
        quantity,
        unit: match.unit || 'units',
        currentStock: match.stockCount,
        projectedStock,
      });

      return {
        accepted: true,
        stagedForConfirmation: true,
        productName: match.name,
        direction,
        quantity,
        currentStock: match.stockCount,
        projectedStock,
      };
    }

    if (actionType === 'EDIT_ITEM') {
      const prodId = typeof args.productId === 'string' ? args.productId : '';
      const prodName = typeof args.productName === 'string' ? args.productName : '';
      const match =
        (prodId ? ctx.catalog.find((c) => c.id === prodId) : undefined) ??
        (prodName
          ? ctx.catalog.find((c) => c.name.toLowerCase() === prodName.toLowerCase()) ??
            findBestCatalogMatch(prodName, ctx.catalog)
          : undefined);

      if (!match) {
        return { accepted: false, reason: 'Item not found in catalog.' };
      }

      const desiredStock =
        typeof args.newStock === 'number' && Number.isFinite(args.newStock) && args.newStock >= 0
          ? args.newStock
          : undefined;

      if (desiredStock !== undefined) {
        const diff = Number((desiredStock - match.stockCount).toFixed(3));
        if (Math.abs(diff) >= 0.0001) {
          const direction: 'RESTOCK' | 'SALE' = diff > 0 ? 'RESTOCK' : 'SALE';
          ctx.proposedActions.push({
            id: `tool-act-${Date.now()}-${seq}`,
            type: 'ADJUST_STOCK',
            productId: match.id,
            productName: match.name,
            direction,
            quantity: Math.abs(diff),
            unit: match.unit || 'units',
            currentStock: match.stockCount,
            projectedStock: desiredStock,
          });
        }
      }

      const hasAttrEdit =
        typeof args.newName === 'string' ||
        (typeof args.newPrice === 'number' && Number.isFinite(args.newPrice) && args.newPrice >= 0) ||
        (typeof args.newThreshold === 'number' &&
          Number.isFinite(args.newThreshold) &&
          args.newThreshold >= 0) ||
        typeof args.newCategory === 'string';

      if (hasAttrEdit) {
        ctx.proposedActions.push({
          id: `tool-edit-${Date.now()}-${seq}`,
          type: 'EDIT_ITEM',
          productId: match.id,
          productName: match.name,
          newName: typeof args.newName === 'string' ? args.newName.trim() : undefined,
          newPrice:
            typeof args.newPrice === 'number' && Number.isFinite(args.newPrice) && args.newPrice >= 0
              ? args.newPrice
              : undefined,
          newThreshold:
            typeof args.newThreshold === 'number' &&
            Number.isFinite(args.newThreshold) &&
            args.newThreshold >= 0
              ? args.newThreshold
              : undefined,
          newCategory:
            typeof args.newCategory === 'string' ? args.newCategory.trim() : undefined,
        });
      }

      return { accepted: true, stagedForConfirmation: true, productName: match.name };
    }

    if (actionType === 'CREATE_ITEM') {
      const itemName = typeof args.productName === 'string' ? args.productName.trim() : '';
      const stockCount =
        typeof args.stockCount === 'number' && Number.isFinite(args.stockCount) && args.stockCount >= 0
          ? args.stockCount
          : typeof args.quantity === 'number' && Number.isFinite(args.quantity) && args.quantity >= 0
          ? args.quantity
          : 1;
      const unitPrice =
        typeof args.unitPrice === 'number' && Number.isFinite(args.unitPrice)
          ? args.unitPrice
          : NaN;

      if (!itemName) {
        return { accepted: false, reason: 'Product name is required.' };
      }
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        return {
          accepted: false,
          reason:
            'Missing unit price. Ask the shopkeeper for the exact price per unit (in ₹) before calling CREATE_ITEM.',
        };
      }

      ctx.proposedActions.push({
        id: `tool-create-${Date.now()}-${seq}`,
        type: 'CREATE_ITEM',
        name: itemName,
        category: typeof args.category === 'string' && args.category.trim() ? args.category.trim() : 'General',
        stockCount,
        unitPrice: Number(unitPrice.toFixed(2)),
        reorderThreshold: 10,
        supplier: typeof args.supplier === 'string' && args.supplier.trim() ? args.supplier.trim() : 'Direct Vendor',
        unit: typeof args.unit === 'string' && args.unit.trim() ? args.unit.trim() : 'units',
      });

      return {
        accepted: true,
        stagedForConfirmation: true,
        name: itemName,
        stockCount,
        unitPrice: Number(unitPrice.toFixed(2)),
      };
    }

    return { accepted: false, reason: `Unsupported actionType: ${actionType}` };
  }

  return { error: `Unknown tool: ${name}` };
}

/**
 * Server-side AI assistant using @google/genai with:
 * - System prompt loaded from agent/system-prompt.txt
 * - 5-step tool-calling loop with per-tool timeouts and error boundaries
 * - Strictly user-scoped read tools + Human-in-the-Loop proposal tool
 * - Active Gemini 3.5 model selection + local fallback
 */
export async function runServerInventoryAgent({
  message,
  audioBuffer,
  mimeType,
  history,
  catalog,
  recentTransactions = [],
  ownerId,
}: {
  message?: string;
  audioBuffer?: Buffer;
  mimeType?: string;
  history: AgentChatTurn[];
  catalog: AgentInventoryItem[];
  recentTransactions?: CopilotTransactionSummary[];
  ownerId?: string;
}): Promise<AgentResponsePayload> {
  const apiKey = process.env.GEMINI_API_KEY;
  const isKeyConfigured =
    apiKey && apiKey.trim().length > 0 && apiKey !== 'your-gemini-api-key-here';

  const effectiveMessage = message?.trim() || 'Voice note recorded';

  if (!isKeyConfigured) {
    if (audioBuffer && !message?.trim()) {
      return {
        reply:
          'Audio transcription requires GEMINI_API_KEY on the server, or use browser voice dictation / type your inventory query.',
        proposedActions: [],
        mode: 'local',
      };
    }
    return runLocalInventoryAgent(effectiveMessage, catalog, history, { recentTransactions });
  }

  const ai = new GoogleGenAI({ apiKey });
  const basePrompt = await loadSystemPrompt();
  const safeMsg = (message || '').replace(/<\/?user_message>/gi, '').slice(0, 1000);

  const ctx: ToolExecutionContext = {
    ownerId,
    catalog,
    recentTransactions,
    proposedActions: [],
    highlights: [],
  };

  const buildInitialContents = (): Content[] => {
    const userParts: Part[] = [];
    if (audioBuffer) {
      userParts.push({
        inlineData: {
          data: audioBuffer.toString('base64'),
          mimeType: mimeType || 'audio/webm',
        },
      });
      userParts.push({
        text: safeMsg
          ? `Listen to the attached shopkeeper audio (which may be in Hindi, Telugu, Hinglish, Tenglish, or English) and also consider <user_message>\n${safeMsg}\n</user_message>. Use tools to inspect stock/transactions and answer or propose confirmed changes.`
          : 'Listen carefully to the attached shopkeeper audio (Hindi, Telugu, Hinglish, Tenglish, or English), use tools to check inventory/transactions, and respond clearly in clean Markdown (or propose a confirmed stock change via propose_inventory_action).',
      });
    } else {
      userParts.push({
        text: `<user_message>\n${safeMsg}\n</user_message>`,
      });
    }

    return [
      ...history.slice(-8).map((turn) => ({
        role: turn.role === 'user' ? ('user' as const) : ('model' as const),
        parts: [{ text: turn.content.replace(/<\/?user_message>/gi, '').slice(0, 800) }],
      })),
      {
        role: 'user',
        parts: userParts,
      },
    ];
  };

  const runWithModel = async (modelId: string): Promise<string | null> => {
    const contents = buildInitialContents();

    for (let step = 0; step < MAX_TOOL_STEPS; step += 1) {
      const response = await withTimeout(
        ai.models.generateContent({
          model: modelId,
          contents,
          config: {
            systemInstruction: basePrompt,
            tools: [{ functionDeclarations: agentTools }],
            temperature: 0.25,
          },
        }),
        10_000,
        `generateContent:${modelId}`
      );

      const calls = response.functionCalls;
      if (!calls || calls.length === 0) {
        return response.text?.trim() || null;
      }

      const modelContent = response.candidates?.[0]?.content;
      if (modelContent) {
        contents.push(modelContent);
      }

      const responseParts: Part[] = [];
      for (const call of calls.slice(0, 6)) {
        const fnName = call.name || 'unknown';
        const fnArgs =
          call.args && typeof call.args === 'object'
            ? (call.args as Record<string, unknown>)
            : {};

        let toolResult: Record<string, unknown>;
        try {
          toolResult = await withTimeout(
            executeAgentTool(fnName, fnArgs, ctx),
            TOOL_TIMEOUT_MS,
            fnName
          );
        } catch (err) {
          toolResult = {
            error:
              err instanceof Error
                ? err.message
                : `Tool execution failed for ${fnName}`,
          };
        }

        responseParts.push(
          createPartFromFunctionResponse(call.id || fnName, fnName, toolResult)
        );
      }

      contents.push({
        role: 'user',
        parts: responseParts,
      });
    }

    return null;
  };

  let finalReply: string | null = null;
  try {
    finalReply = await runWithModel(PRIMARY_MODEL);
  } catch {
    ctx.proposedActions = [];
    try {
      finalReply = await runWithModel(FALLBACK_MODEL);
    } catch {
      finalReply = null;
    }
  }

  if (!finalReply) {
    if (audioBuffer && !message?.trim()) {
      return {
        reply:
          'Audio AI service is temporarily busy right now. Please try your voice note again in a moment or type your request.',
        proposedActions: [],
        mode: 'local',
      };
    }
    return runLocalInventoryAgent(effectiveMessage, catalog, history, { recentTransactions });
  }

  return {
    reply: finalReply,
    transcript: safeMsg || (audioBuffer ? 'Voice note processed' : undefined),
    highlights: ctx.highlights,
    proposedActions: ctx.proposedActions,
    mode: 'gemini',
  };
}
