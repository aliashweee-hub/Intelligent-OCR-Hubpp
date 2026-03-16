import { useState, useRef, useEffect } from "react";
import { useAiChat, useAiAnalyze } from "@workspace/api-client-react";
import { Bot, Mic, Send, Sparkles, TrendingUp, AlertCircle, ChevronLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function AiAssistant() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{role: 'user'|'ai', text: string}[]>([
    { role: 'ai', text: 'أهلاً بك في المساعد الذكي! يمكنني تحليل المبيعات، اقتراح طلبات الشراء، أو الرد على استفساراتك حول النظام.' }
  ]);
  const [isListening, setIsListening] = useState(false);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  const { data: analysis } = useAiAnalyze();
  const chatMutation = useAiChat({
    mutation: {
      onSuccess: (data) => {
        setMessages(prev => [...prev, { role: 'ai', text: data.reply }]);
      }
    }
  });

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || chatMutation.isPending) return;
    
    const msg = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: msg }]);
    setInput("");
    chatMutation.mutate({ data: { message: msg } });
  };

  // Simplified Voice recognition using Web Speech API
  const toggleListen = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }
    
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = 'ar-SA';
      recognition.continuous = false;
      
      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onresult = (e: any) => {
        const transcript = e.results[0][0].transcript;
        setInput(prev => prev + " " + transcript);
      };
      
      recognition.start();
    } else {
      alert("متصفحك لا يدعم التعرف على الصوت");
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-6">
      {/* Right Column: AI Analysis & Insights */}
      <div className="w-[350px] flex flex-col gap-6">
        <div className="bg-gradient-to-br from-indigo-900/50 to-purple-900/50 border border-indigo-500/30 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/20 blur-3xl rounded-full" />
          <h3 className="text-xl font-bold text-white flex items-center gap-2 mb-6 relative z-10">
            <Sparkles className="w-5 h-5 text-indigo-400" /> رؤى استراتيجية
          </h3>
          
          <div className="space-y-4 relative z-10">
            {analysis?.insights?.map((insight, i) => (
              <div key={i} className="bg-black/20 backdrop-blur-md rounded-xl p-4 border border-white/10">
                <div className="flex items-center gap-2 mb-2">
                  {insight.type === 'sales' ? <TrendingUp className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-amber-400" />}
                  <h4 className="font-bold text-sm text-white/90">{insight.title}</h4>
                </div>
                <p className="text-xs text-white/70 leading-relaxed">{insight.message}</p>
              </div>
            ))}
            
            {!analysis && (
              <div className="animate-pulse space-y-4">
                {[1,2].map(i => <div key={i} className="h-24 bg-white/5 rounded-xl border border-white/10" />)}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-3xl p-6">
          <h3 className="font-bold text-sm text-muted-foreground mb-4">أوامر سريعة</h3>
          <div className="space-y-2">
            {[
              "لخص مبيعات اليوم",
              "ما هي المنتجات التي تحتاج طلب شراء؟",
              "اعرض ديون العملاء",
            ].map(cmd => (
              <button 
                key={cmd}
                onClick={() => { setInput(cmd); handleSend(); }}
                className="w-full text-right p-3 rounded-xl bg-white/5 hover:bg-primary/10 hover:text-primary transition-colors border border-transparent hover:border-primary/20 text-sm flex justify-between items-center group"
              >
                {cmd}
                <ChevronLeft className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Left Column: Chat Interface */}
      <div className="flex-1 bg-card/50 backdrop-blur-xl border border-white/10 rounded-3xl flex flex-col overflow-hidden relative shadow-xl">
        <div className="p-6 border-b border-white/10 bg-white/5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-primary to-purple-500 flex items-center justify-center shadow-lg shadow-primary/20">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-lg">جمناي المساعد</h2>
            <p className="text-xs text-primary/80 font-medium">متصل ومستعد للمساعدة</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <AnimatePresence>
            {messages.map((m, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`
                  max-w-[80%] p-4 rounded-2xl leading-relaxed text-sm
                  ${m.role === 'user' 
                    ? 'bg-primary text-white rounded-tr-none shadow-lg shadow-primary/20' 
                    : 'bg-white/10 text-foreground rounded-tl-none border border-white/10'}
                `}>
                  {m.text}
                </div>
              </motion.div>
            ))}
            {chatMutation.isPending && (
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="flex justify-end"
              >
                <div className="bg-white/10 border border-white/10 p-4 rounded-2xl rounded-tl-none flex gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce" />
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce delay-100" />
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce delay-200" />
                </div>
              </motion.div>
            )}
            <div ref={chatEndRef} />
          </AnimatePresence>
        </div>

        <div className="p-4 bg-background/50 border-t border-white/10">
          <form onSubmit={handleSend} className="flex gap-2">
            <button 
              type="button"
              onClick={toggleListen}
              className={`p-4 rounded-xl flex-shrink-0 transition-all ${
                isListening 
                  ? 'bg-rose-500 text-white shadow-[0_0_20px_rgba(244,63,94,0.4)] animate-pulse' 
                  : 'bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground border border-white/10'
              }`}
            >
              <Mic className="w-5 h-5" />
            </button>
            <input 
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="اكتب رسالتك أو استخدم الميكروفون للتحدث..."
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-5 py-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-foreground"
            />
            <button 
              type="submit"
              disabled={!input.trim() || chatMutation.isPending}
              className="px-6 py-4 bg-primary text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Send className="w-5 h-5 rtl:rotate-180" /> إرسال
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
