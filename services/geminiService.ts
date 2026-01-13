
import { GoogleGenAI } from "@google/genai";
import { Message, Role, ImageAttachment } from "../types";

// Interface para o payload de retorno
interface StreamPayload {
  text?: string;
  image?: ImageAttachment;
}

// Função utilitária para pausa (delay)
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const sendMessageStream = async (
  messages: Message[],
  onChunk: (payload: StreamPayload) => void
) => {
  // Chave de API configurada
  const apiKey = process.env.API_KEY || "AIzaSyDs97zWc8qTrrIAYFwkJ5QkSvLnq-nSfgU"; 
  
  if (!apiKey) {
    onChunk({ text: "⚠️ **Configuração Necessária**\n\nA chave de API não foi detectada. Por favor, configure a variável de ambiente ou verifique o código." });
    return;
  }

  const ai = new GoogleGenAI({ apiKey: apiKey });
  
  if (messages.length === 0) return;

  const lastMsg = messages[messages.length - 1];

  // --- PREPARAÇÃO DO HISTÓRICO ---
  const history = messages.slice(0, -1).map(msg => {
    const parts = [];
    if (msg.image) {
      parts.push({
        inlineData: {
          data: msg.image.data,
          mimeType: msg.image.mimeType
        }
      });
    }
    parts.push({ text: msg.content || " " });
    
    return {
      role: msg.role === Role.USER ? "user" : "model",
      parts: parts
    };
  });

  const lastParts = [];
  if (lastMsg.image) {
    lastParts.push({
      inlineData: {
        data: lastMsg.image.data,
        mimeType: lastMsg.image.mimeType
      }
    });
  }
  lastParts.push({ text: lastMsg.content || "Analise a entrada." });

  // Lista de modelos para tentar em ordem de preferência
  // Se o 3.0 falhar (sobrecarregado), tenta o 2.0 Flash (muito estável)
  const modelsToTry = ["gemini-3-flash-preview", "gemini-2.0-flash-exp", "gemini-flash-latest"];
  let lastError;
  let success = false;

  for (const model of modelsToTry) {
    if (success) break;

    try {
      const chat = ai.chats.create({
        model: model,
        history: history,
        config: {
          systemInstruction: "Você é PG.ai (Lumina), uma IA avançada em Português do Brasil. Responda com clareza, elegância e precisão técnica quando necessário.",
        }
      });

      const result = await chat.sendMessageStream({ message: lastParts });

      for await (const chunk of result) {
        const text = chunk.text;
        if (text) {
          onChunk({ text: text });
          success = true;
        }
      }

      // Se chegamos aqui sem erro, funcionou
      if (success) return;

    } catch (error: any) {
      console.warn(`Falha ao conectar com modelo ${model}:`, error);
      lastError = error;
      
      const errStr = error.toString().toLowerCase();
      
      // Se for erro de permissão (chave inválida), não adianta tentar outro modelo
      if (errStr.includes('403') || errStr.includes('permission_denied') || errStr.includes('key')) {
         break;
      }

      // Se for erro 429 (Too Many Requests), continua para o próximo modelo do loop imediatamente
      // Se for o último modelo, o loop termina e o erro é tratado abaixo
    }
  }

  // Se nenhum modelo funcionou, exibe o erro do último tentado
  if (!success && lastError) {
    console.error("Gemini API Error (All Models Failed):", lastError);
    const errorStr = lastError.toString().toLowerCase();
    
    if (errorStr.includes('429') || errorStr.includes('quota') || errorStr.includes('exhausted')) {
         onChunk({ text: "⚠️ **Sistema Sobrecarregado**\n\nTodos os modelos estão ocupados no momento. Aguarde alguns segundos e tente novamente." });
    } else if (errorStr.includes('403') || errorStr.includes('permission_denied') || errorStr.includes('key')) {
        onChunk({ text: "⚠️ **Chave de API Bloqueada (403)**\n\nA chave de API fornecida foi rejeitada. Verifique no Google AI Studio." });
    } else {
        onChunk({ text: `**Erro de Conexão**: ${lastError.message || "Falha desconhecida"}.` });
    }
  }
};
