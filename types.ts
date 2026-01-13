
export enum Role {
  USER = 'user',
  ASSISTANT = 'assistant'
}

export interface ImageAttachment {
  data: string; // base64
  mimeType: string;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: Date;
  image?: ImageAttachment; // Imagem enviada pelo usuário
  generatedImage?: ImageAttachment; // Imagem gerada pela IA
  isStreaming?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
}
