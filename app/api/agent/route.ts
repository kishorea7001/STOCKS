import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { runServerInventoryAgent } from '@/lib/ai-agent';
import { AgentInventoryItem } from '@/lib/agent-types';
import { agentRequestSchema, readJsonWithLimit } from '@/lib/validation';
import { logAuditEvent, requireAuth, safeErrorResponse } from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

/**
 * POST /api/agent
 * Authenticated conversational AI assistant endpoint.
 * - Requires active PostgreSQL session + same-origin verification
 * - Enforces distributed per-user rate limit & bounded 64KB JSON body
 * - Uses authenticated owner's active PostgreSQL catalog when available
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`ai:agent:${auth.session.userId}`, 25, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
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

    if (parsed.data.catalog && parsed.data.catalog.length > 0) {
      catalog = parsed.data.catalog;
    } else {
      const dbProducts = await db.product.findMany({
        where: {
          ownerId: auth.session.userId,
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
      });

      catalog = dbProducts.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        stockCount: Number(p.currentStock),
        reorderThreshold: 20,
        unitPrice: Number(p.pricePerUnit),
        unit: p.unit,
      }));
    }

    const result = await runServerInventoryAgent({
      message: parsed.data.message,
      history: parsed.data.history,
      catalog,
    });

    await logAuditEvent({
      actorId: auth.session.userId,
      action: 'AI_AGENT_CHAT',
      targetType: 'AI',
      metadata: {
        mode: result.mode,
        proposedCount: result.proposedActions.length,
      },
      request,
    });

    return NextResponse.json({ success: true, data: result }, { status: 200 });
  } catch (error) {
    return safeErrorResponse('POST /api/agent', error);
  }
}
