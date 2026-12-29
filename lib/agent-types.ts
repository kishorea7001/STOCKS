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

export interface StoreProfileData {
  id?: string;
  shopName: string;
  ownerName: string;
  preferredLanguage: 'Hinglish' | 'Telugu' | 'Hindi' | 'Tenglish' | 'English';
  lowStockThresholdDefault: number;
  tonePreference: 'concise' | 'detailed';
  updatedAt?: string;
}

export const DEFAULT_STORE_PROFILE: StoreProfileData = {
  shopName: 'Ramesh Kirana',
  ownerName: 'Ramesh',
  preferredLanguage: 'Hinglish',
  lowStockThresholdDefault: 10,
  tonePreference: 'concise',
};

export interface CopilotTransactionSummary {
  productId?: string;
  productName: string;
  actionType: string;
  quantityChanged: number;
  unit?: string;
  rawTranscript?: string;
  createdAt: string;
}

export type CopilotIntent = 'QA' | 'STOCK_ACTION' | 'LOW_STOCK_ALERT' | 'SUMMARY';

export interface CopilotProposedChange {
  productId: string;
  productName: string;
  action: 'SALE' | 'RESTOCK';
  quantity: number;
  unit: string;
  currentStock: number;
  newProjectedStock: number;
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
      newStock?: number;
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
  detectedIntent?: CopilotIntent;
  transcript?: string;
  referencedIds?: string[];
  proposedChanges?: CopilotProposedChange[];
  followUpSuggestions?: string[];
  highlights?: AgentHighlight[];
  proposedActions: AgentProposedAction[];
  storeProfile?: StoreProfileData;
  mode: 'gemini' | 'local';
}
