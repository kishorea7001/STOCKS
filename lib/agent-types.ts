export interface AgentInventoryItem {
  id: string;
  name: string;
  category: string;
  stockCount: number;
  reorderThreshold: number;
  unitPrice: number;
  unit?: string;
  supplier?: string;
}

export interface AgentChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export type AgentProposedAction =
  | {
      id: string;
      type: 'ADJUST_STOCK';
      productId: string;
      productName: string;
      direction: 'SALE' | 'RESTOCK';
      quantity: number;
      unit?: string;
      currentStock: number;
      projectedStock: number;
    }
  | {
      id: string;
      type: 'EDIT_ITEM';
      productId: string;
      productName: string;
      newName?: string;
      newPrice?: number;
      newThreshold?: number;
      newCategory?: string;
    }
  | {
      id: string;
      type: 'CREATE_ITEM';
      name: string;
      category: string;
      stockCount: number;
      unitPrice: number;
      reorderThreshold?: number;
      supplier?: string;
      unit?: string;
    };

export interface AgentHighlight {
  label: string;
  value: string;
  tone?: 'normal' | 'warning';
}

export interface AgentResponsePayload {
  reply: string;
  highlights?: AgentHighlight[];
  proposedActions: AgentProposedAction[];
  mode: 'gemini' | 'local';
}
