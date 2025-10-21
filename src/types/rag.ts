export interface ProductContext {
  id: string;
  title: string;
  content: string;
  category: 'product' | 'pricing' | 'meeting' | 'general';
  tags: string[];
  embedding?: number[];
  createdAt: Date;
  updatedAt: Date;
}

export interface RAGQuery {
  query: string;
  originalEmail: string;
  topK?: number;
}

export interface RAGResult {
  contexts: ProductContext[];
  suggestedReply: string;
  confidence: number;
  sources: string[];
}

export interface VectorSearchResult {
  id: string;
  score: number;
  payload: ProductContext;
}