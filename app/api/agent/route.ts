import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { runServerInventoryAgent } from '@/lib/ai-agent';
import { AgentInventoryItem, CopilotTransactionSummary } from '@/lib/agent-types';
import { agentRequestSchema, readJsonWithLimit } from '@/lib/validation';
import {
  getClientIp,
  getSessionFromRequest,
  hashIp,
  logAuditEvent,
  safeErrorResponse,
  verifySameOrigin,
} from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

/**
 * POST /api/agent
 * Tool-calling AI Store Assistant endpoint (max 5 steps, per-tool timeouts, user-scoped).
 * - Strictly enforces same-origin verification (CSRF protection)
 * - Scopes all DB queries and tool execution to authenticated session.userId (or bounded Demo sandbox)
 */
export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, error: 'Cross-origin request rejected.' },
      { status: 403 }
    );
  }

  try {
    const session = await getSessionFromRequest(request).catch(() => null);
    const rateKey = session
      ? `ai:agent:user:${session.userId}`
      : `ai:agent:sandbox:${hashIp(getClientIp(request))}`;
    const limit = session ? 30 : 15;

    const rl = await checkRateLimitAsync(rateKey, limit, 60_000);
    if (!rl.allowed) return rateLimitResponse(rl);

    const bodyRead = await readJsonWithLimit(request, 65_536);
    if (!bodyRead.ok) {
      return NextResponse.json(
        {
          success: false,
          error: bodyRead.status === 413 ? 'Payload too large.' : 'Invalid JSON payload.',
        },
        { status: bodyRead.status }
      );
    }

    const parsed = agentRequestSchema.safeParse(bodyRead.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid chat request.',
        },
        { status: 400 }
      );
    }

    let catalog: AgentInventoryItem[] = [];
    let recentTransactions: CopilotTransactionSummary[] =
      parsed.data.recentTransactions ?? [];

    if (session) {
      const [dbProducts, dbLogs] = await Promise.all([
        db.product.findMany({
          where: {
            ownerId: session.userId,
            deletedAt: null,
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
        }),
        db.transactionLog.findMany({
          where: {
            product: { ownerId: session.userId },
          },
          orderBy: { createdAt: 'desc' },
          take: 30,
          select: {
            productId: true,
            actionType: true,
            quantityChanged: true,
            rawTranscript: true,
            createdAt: true,
            product: { select: { name: true, unit: true } },
          },
        }),
      ]);

      catalog = dbProducts.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        stockCount: Number(p.currentStock),
        reorderThreshold: 10,
        unitPrice: Number(p.pricePerUnit),
        unit: p.unit,
      }));

      recentTransactions = dbLogs.map((l) => ({
        productId: l.productId,
        productName: l.product.name,
        actionType: l.actionType,
        quantityChanged: Number(l.quantityChanged),
        unit: l.product.unit,
        rawTranscript: l.rawTranscript,
        createdAt: l.createdAt.toISOString(),
      }));
    } else if (parsed.data.catalog && parsed.data.catalog.length > 0) {
      catalog = parsed.data.catalog;
    } else {
      return NextResponse.json(
        { success: false, error: 'Authentication or active catalog context required.' },
        { status: 401 }
      );
    }

    const result = await runServerInventoryAgent({
      message: parsed.data.message,
      history: parsed.data.history,
      catalog,
      recentTransactions,
      ownerId: session?.userId,
    });

    if (session) {
      await logAuditEvent({
        actorId: session.userId,
        action: 'AI_AGENT_CHAT',
        targetType: 'AI',
        metadata: {
          mode: result.mode,
          proposedCount: result.proposedActions.length,
        },
        request,
      });
    }

    return NextResponse.json({ success: true, data: result }, { status: 200 });
  } catch (error) {
    return safeErrorResponse('POST /api/agent', error);
  }
}
