
import React, { useState, useRef, useEffect } from 'react';
import { Role, Message, ChatSession, ImageAttachment } from './types';
import { sendMessageStream } from './services/geminiService';
import { SendIcon, PlusIcon, MenuIcon, UserIcon, TrashIcon, LuminaAvatar, ImageIcon, CloseIcon, CopyIcon, CheckIcon, DownloadIcon } from './components/Icons';

// Componente CodeBlock Simplificado
const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [isCopied, setIsCopied] = useState(false);

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(code);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="my-4 rounded-lg overflow-hidden border border-neutral-800 bg-neutral-950 shadow-sm group/code">
      <div className="flex items-center justify-between px-4 py-2 bg-neutral-900/80 border-b border-neutral-800 select-none">
        <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase tracking-wider">
          {language || 'CODE'}
        </span>
        <button 
          onClick={copyToClipboard}
          className="flex items-center gap-1.5 px-2 py-1 rounded hover:bg-amber-500/10 transition-all text-xs text-neutral-400 hover:text-amber-400 cursor-pointer"
        >
          {isCopied ? (
            <>
              <CheckIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Copiado!</span>
            </>
          ) : (
            <>
              <CopyIcon className="w-3.5 h-3.5" />
              <span>Copiar</span>
            </>
          )}
        </button>
      </div>
      <div className="p-4 overflow-x-auto bg-[#050505]">
        <pre className="font-mono text-sm leading-relaxed text-neutral-300">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<ImageAttachment | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<'Idle' | 'Thinking' | 'Speaking'>('Idle');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [sessions, aiStatus]);

  useEffect(() => {
    if (sessions.length === 0) {
      createNewSession();
    }
  }, []);

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: Math.random().toString(36).substring(7),
      title: 'Nova Iluminação',
      messages: [],
      createdAt: new Date(),
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const deleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSessions(prev => {
      const filtered = prev.filter(s => s.id !== id);
      if (activeSessionId === id) {
        setActiveSessionId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
  };

  const handleCopyMessage = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  const downloadImage = (base64Data: string, mimeType: string) => {
    const link = document.createElement('a');
    link.href = `data:${mimeType};base64,${base64Data}`;
    link.download = `lumina-generated-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Data = reader.result as string;
        const cleanBase64 = base64Data.split(',')[1];
        setSelectedImage({
          data: cleanBase64,
          mimeType: file.type
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const renderMessageContent = (content: string) => {
    const parts = content.split(/```(\w*)\n([\s\S]*?)```/g);
    const elements: React.ReactNode[] = [];

    for (let i = 0; i < parts.length; i += 3) {
      const text = parts[i];
      const lang = parts[i + 1];
      const code = parts[i + 2];

      if (text) {
        elements.push(
          <span key={`text-${i}`} className="whitespace-pre-wrap">{text}</span>
        );
      }
      if (code !== undefined) {
        elements.push(
          <CodeBlock key={`code-${i}`} language={lang} code={code} />
        );
      }
    }
    return elements;
  };

  const activeSession = sessions.find(s => s.id === activeSessionId);

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || !activeSessionId || isLoading) return;

    setAiStatus('Thinking');
    const userMessage: Message = {
      id: Date.now().toString(),
      role: Role.USER,
      content: input.trim() || (selectedImage ? "Busco clareza sobre esta imagem." : ""),
      timestamp: new Date(),
      image: selectedImage || undefined
    };

    const assistantId = (Date.now() + 1).toString();
    const assistantMessage: Message = {
      id: assistantId,
      role: Role.ASSISTANT,
      content: '',
      timestamp: new Date(),
      isStreaming: true,
    };

    setInput('');
    setSelectedImage(null);
    setIsLoading(true);

    setSessions(prev => prev.map(s => {
      if (s.id === activeSessionId) {
        const updatedMessages = [...s.messages, userMessage, assistantMessage];
        const title = s.messages.length === 0 ? userMessage.content.slice(0, 30) : s.title;
        return { ...s, messages: updatedMessages, title };
      }
      return s;
    }));

    const updatedHistory = activeSession ? [...activeSession.messages, userMessage] : [userMessage];
    streamResponse(updatedHistory, assistantId);
  };

  const streamResponse = async (history: Message[], assistantId: string) => {
    try {
      let fullContent = '';
      setAiStatus('Speaking');
      
      await sendMessageStream(history, (payload) => {
        if (payload.text) {
          fullContent += payload.text;
        }
        
        setSessions(prev => prev.map(s => {
          if (s.id === activeSessionId) {
            return {
              ...s,
              messages: s.messages.map(m => {
                if (m.id === assistantId) {
                  return { 
                    ...m, 
                    content: fullContent,
                    generatedImage: payload.image || m.generatedImage
                  };
                }
                return m;
              })
            };
          }
          return s;
        }));
      });

      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            messages: s.messages.map(m => 
              m.id === assistantId ? { ...m, isStreaming: false } : m
            )
          };
        }
        return s;
      }));
    } catch (error: any) {
      console.error("Erro no stream:", error);
      let errorMsg = 'A conexão luminosa foi interrompida.';
      
      if (error instanceof Error) {
        errorMsg += ` Detalhes: ${error.message}`;
      } else if (typeof error === 'string') {
        errorMsg += ` Detalhes: ${error}`;
      } else {
        errorMsg += ` Código: ${JSON.stringify(error)}`;
      }
      
      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            messages: s.messages.map(m => 
              m.id === assistantId ? { ...m, content: errorMsg, isStreaming: false } : m
            )
          };
        }
        return s;
      }));
    } finally {
      setIsLoading(false);
      setAiStatus('Idle');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-black text-neutral-200 font-sans">
      <aside 
        className={`${isSidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 ease-in-out border-r border-neutral-800 flex flex-col glass overflow-hidden`}
      >
        <div className="p-4 flex flex-col h-full">
          <button 
            onClick={createNewSession}
            className="flex items-center gap-2 w-full py-2 px-3 rounded-lg border border-amber-500/30 bg-amber-900/20 hover:bg-amber-900/30 transition-all mb-4 text-xs font-semibold group"
          >
            <PlusIcon className="w-4 h-4 group-hover:rotate-90 transition-transform text-amber-400" /> 
            <span className="text-amber-400/90 group-hover:text-amber-300">Nova Iluminação</span>
          </button>

          <div className="flex-1 overflow-y-auto space-y-1.5 scrollbar-hide">
            <p className="text-[10px] uppercase tracking-widest text-neutral-500 font-bold px-1 mb-2">Memórias</p>
            {sessions.map(session => (
              <div 
                key={session.id}
                onClick={() => setActiveSessionId(session.id)}
                className={`group flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition-all ${activeSessionId === session.id ? 'bg-amber-900/10 border-amber-500/30 border' : 'hover:bg-white/5 border border-transparent'}`}
              >
                <div className={`flex-1 truncate text-xs font-medium pr-2 transition-colors ${activeSessionId === session.id ? 'text-amber-200' : 'text-neutral-400 group-hover:text-neutral-200'}`}>
                  {session.title}
                </div>
                <button 
                  onClick={(e) => deleteSession(e, session.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:text-amber-400 transition-opacity"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-auto pt-4 border-t border-neutral-800">
            <div className="flex items-center gap-3 p-2 bg-neutral-900/50 rounded-xl border border-neutral-800">
              <LuminaAvatar className="w-8 h-8" animate={aiStatus !== 'Idle'} />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-amber-100">Lumina Core</span>
                <span className="text-[10px] text-neutral-500 uppercase tracking-tighter">
                  Status: {aiStatus === 'Idle' ? 'Sereno' : 'Iluminando...'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative h-full bg-black">
        <header className="h-16 border-b border-neutral-800 glass flex items-center px-6 justify-between z-10">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-neutral-900 rounded-lg transition-colors text-neutral-400 hover:text-white"
            >
              <MenuIcon />
            </button>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-xl tracking-tighter bg-gradient-to-r from-white via-amber-200 to-amber-500 bg-clip-text text-transparent">
                PG.ai
              </h1>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border border-amber-500/30 text-amber-400 bg-amber-500/5">LUMINA</span>
            </div>
          </div>
        </header>

        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 scroll-smooth"
        >
          {activeSession?.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto">
              <div className="relative mb-8">
                <div className="absolute inset-0 blur-3xl opacity-20 animate-pulse bg-amber-200" />
                <LuminaAvatar className="w-24 h-24 relative z-10" animate={true} />
              </div>
              <h2 className="text-3xl font-bold mb-4 tracking-tight text-white">Eu sou <span className="text-amber-400">Lumina</span>.</h2>
              <p className="text-neutral-400 leading-relaxed mb-6">
                Clareza absoluta. Estou aqui para iluminar seus dados e guiar seu conhecimento com precisão divina.
              </p>
            </div>
          ) : (
            activeSession?.messages.map((msg) => (
              <div key={msg.id} className={`flex gap-4 md:gap-6 ${msg.role === Role.USER ? 'flex-row-reverse' : ''} group animate-in fade-in slide-in-from-bottom-2 duration-500`}>
                <div className={`flex-shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center transition-all ${msg.role === Role.USER ? 'bg-neutral-800 border border-neutral-700' : 'bg-neutral-900 border border-neutral-800'}`}>
                  {msg.role === Role.USER ? <UserIcon className="w-5 h-5 text-neutral-400" /> : <LuminaAvatar className="w-7 h-7" animate={msg.isStreaming} />}
                </div>
                <div className={`flex-1 max-w-3xl space-y-3 ${msg.role === Role.USER ? 'text-right flex flex-col items-end' : ''}`}>
                  
                  {/* Imagem Enviada pelo Usuário */}
                  {msg.image && (
                    <div className="relative group/img overflow-hidden rounded-2xl border border-neutral-800 max-w-xs">
                      <img src={`data:${msg.image.mimeType};base64,${msg.image.data}`} alt="Anexo" className="w-full h-auto object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity" />
                    </div>
                  )}

                  <div className={`relative group/bubble inline-block px-5 py-4 rounded-2xl text-sm leading-relaxed shadow-sm w-full ${msg.role === Role.USER ? 'bg-amber-900/10 border border-amber-500/20 text-amber-100 w-auto' : 'bg-neutral-900/60 border border-neutral-800 text-neutral-200'}`}>
                    <div className={`max-w-none ${msg.role === Role.ASSISTANT ? 'pr-6' : ''}`}>
                      {renderMessageContent(msg.content || (msg.isStreaming && !msg.generatedImage ? '...' : ''))}
                    </div>
                    
                    {/* Imagem Gerada pela IA */}
                    {msg.generatedImage && (
                      <div className="mt-4 relative overflow-hidden rounded-xl border border-amber-500/30 shadow-lg shadow-amber-900/20 group/image">
                        <img 
                          src={`data:${msg.generatedImage.mimeType};base64,${msg.generatedImage.data}`} 
                          alt="Gerada por IA" 
                          className="w-full h-auto max-w-md object-cover animate-in fade-in zoom-in-95 duration-700"
                        />
                        <button
                          onClick={() => downloadImage(msg.generatedImage!.data, msg.generatedImage!.mimeType)}
                          className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-lg opacity-0 group-hover/image:opacity-100 transition-opacity backdrop-blur-md border border-white/10"
                          title="Baixar imagem"
                        >
                          <DownloadIcon className="w-4 h-4" />
                        </button>
                        <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/60 backdrop-blur-md rounded text-[10px] text-amber-200 border border-amber-500/20">
                          Gerada por Lumina
                        </div>
                      </div>
                    )}

                    {msg.role === Role.ASSISTANT && !msg.isStreaming && (
                      <button
                        onClick={() => handleCopyMessage(msg.content, msg.id)}
                        className="absolute top-2 right-2 p-1.5 text-neutral-400 hover:text-white bg-neutral-800/80 hover:bg-neutral-700 rounded-lg opacity-0 group-hover/bubble:opacity-100 transition-all duration-200 border border-white/5"
                        title="Copiar texto completo"
                      >
                        {copiedId === msg.id ? <CheckIcon className="w-3.5 h-3.5 text-emerald-400" /> : <CopyIcon className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                  <div className="text-[9px] text-neutral-600 font-bold px-1 uppercase tracking-widest flex items-center gap-2">
                    {msg.role === Role.ASSISTANT && <span className="text-amber-400/50">Lumina Intelligence</span>}
                    <span>{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {selectedImage && (
          <div className="px-6 py-2 animate-in fade-in slide-in-from-bottom-4">
            <div className="relative inline-block">
              <div className="absolute inset-0 bg-amber-400 blur-lg opacity-20 animate-pulse" />
              <div className="relative rounded-xl border border-amber-500/50 overflow-hidden w-24 h-24 shadow-2xl">
                <img src={`data:${selectedImage.mimeType};base64,${selectedImage.data}`} alt="Preview" className="w-full h-full object-cover" />
                <button 
                  onClick={() => setSelectedImage(null)}
                  className="absolute top-1 right-1 p-1 bg-black/80 rounded-lg text-white hover:bg-amber-600 transition-colors"
                >
                  <CloseIcon className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="p-4 md:p-6 bg-gradient-to-t from-black via-black/90 to-transparent">
          <div className="max-w-4xl mx-auto relative group">
            <div className={`absolute -inset-0.5 bg-gradient-to-r from-white via-amber-400 to-yellow-600 rounded-2xl blur opacity-15 group-focus-within:opacity-30 transition duration-1000 group-focus-within:duration-200 ${isLoading ? 'animate-pulse' : ''}`}></div>
            <div className="relative flex items-end gap-2 bg-neutral-900 border border-neutral-800 rounded-2xl p-2 shadow-2xl">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageSelect} 
                className="hidden" 
                accept="image/*" 
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-3 text-neutral-400 hover:text-amber-400 hover:bg-amber-500/10 rounded-xl transition-all mb-1"
                title="Anexar Imagem"
              >
                <ImageIcon />
              </button>
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Busque a verdade..."
                className="flex-1 bg-transparent text-neutral-100 py-3 px-2 focus:outline-none transition-all resize-none placeholder-neutral-600"
                style={{ minHeight: '44px', maxHeight: '200px' }}
              />
              <button
                onClick={handleSend}
                disabled={(!input.trim() && !selectedImage) || isLoading}
                className={`p-3 rounded-xl transition-all mb-1 ${(!input.trim() && !selectedImage) || isLoading ? 'text-neutral-600' : 'text-neutral-900 bg-amber-400 hover:bg-amber-300 shadow-lg shadow-amber-400/20'}`}
              >
                <SendIcon />
              </button>
            </div>
          </div>
          <p className="text-[10px] text-center text-neutral-600 mt-4 font-medium uppercase tracking-[0.2em]">
            Sincronizado com Lumina Light Speed • Gemini 3.0 Multimodal
          </p>
        </div>
      </main>
    </div>
  );
};

export default App;
