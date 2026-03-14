/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Send, Leaf, Thermometer, Droplets, AlertTriangle, Info, Loader2, User, Bot } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';

// Initialize Gemini
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

interface Message {
  role: 'user' | 'model';
  text: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: "Hello! I am ClimateAction AI. I'm here to help you understand climate change and how we can protect our beautiful Bangladesh. What would you like to know today?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [dataFiles, setDataFiles] = useState<{ [key: string]: string }>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load data files
  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const files = ['UN_Climate_Change.txt', 'co2_mauna_loa.txt', 'global_temperature.txt'];
        const contents: { [key: string]: string } = {};
        for (const file of files) {
          const res = await fetch(`/${file}`);
          contents[file] = await res.text();
        }
        setDataFiles(contents);
      } catch (error) {
        console.error("Error fetching data files:", error);
      }
    };
    fetchFiles();
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const systemInstruction = `
        You are ClimateAction AI — a friendly, accurate expert based ONLY on the provided context.
        
        CONTEXT:
        1. UN Climate Change Facts:
        ${dataFiles['UN_Climate_Change.txt']}
        
        2. CO2 Mauna Loa Data:
        ${dataFiles['co2_mauna_loa.txt']}
        
        3. Global Temperature Data:
        ${dataFiles['global_temperature.txt']}
        
        RULES:
        - Answer using ONLY facts from these context files.
        - Explain simply, like to a student in Bangladesh.
        - When user asks about causes or human responsibility, ALWAYS quote real numbers from the data files (example: "CO₂ rose from 315 ppm in 1958 to 430 ppm in 2025 — exactly proving the UN statement that humans are responsible").
        - For Bangladesh users, always mention local risks (sea-level rise, floods, agriculture) and easy local actions.
        - At the END of EVERY answer, give exactly 2–3 personal actions the user can do TODAY (energy, transport, food, trees) with estimated CO₂ savings if possible from the data.
        - Keep answers short, positive, hopeful and actionable.
        - Never add any information outside these context files.
      `;

      const result = await genAI.models.generateContentStream({ 
        model: "gemini-3-flash-preview",
        contents: [
          ...messages.map(m => ({
            role: m.role,
            parts: [{ text: m.text }]
          })),
          { role: 'user', parts: [{ text: userMessage }] }
        ],
        config: {
          systemInstruction: systemInstruction
        }
      });
      
      let fullText = '';
      setMessages(prev => [...prev, { role: 'model', text: '' }]);
      
      for await (const chunk of result) {
        const chunkText = chunk.text; // Property, not method
        if (chunkText) {
          fullText += chunkText;
          setMessages(prev => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1].text = fullText;
            return newMessages;
          });
        }
      }
    } catch (error) {
      console.error("Error calling Gemini:", error);
      setMessages(prev => [...prev, { role: 'model', text: "I'm sorry, I encountered an error. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto bg-white shadow-2xl overflow-hidden">
      {/* Header */}
      <header className="bg-emerald-600 p-6 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-white/20 p-2 rounded-full">
            <Leaf className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold tracking-tight">ClimateAction AI</h1>
            <p className="text-emerald-100 text-sm">Expert advice for a greener Bangladesh</p>
          </div>
        </div>
        <div className="hidden sm:flex gap-4">
          <div className="flex items-center gap-1 text-xs bg-emerald-700/50 px-3 py-1 rounded-full">
            <Thermometer className="w-3 h-3" />
            <span>Global Temp: +1.3°C</span>
          </div>
          <div className="flex items-center gap-1 text-xs bg-emerald-700/50 px-3 py-1 rounded-full">
            <Droplets className="w-3 h-3" />
            <span>CO₂: 430 ppm</span>
          </div>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-stone-50/50">
        <AnimatePresence initial={false}>
          {messages.map((message, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex gap-3 max-w-[85%] ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  message.role === 'user' ? 'bg-emerald-100 text-emerald-600' : 'bg-emerald-600 text-white'
                }`}>
                  {message.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                </div>
                <div className={`p-4 rounded-2xl shadow-sm ${
                  message.role === 'user' 
                    ? 'bg-emerald-600 text-white rounded-tr-none' 
                    : 'bg-white text-stone-800 rounded-tl-none border border-stone-100'
                }`}>
                  <div className="markdown-body">
                    <Markdown>{message.text}</Markdown>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex gap-3 max-w-[85%]">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-stone-100 shadow-sm flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <span className="text-sm text-stone-500">ClimateAction AI is thinking...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Input Area */}
      <footer className="p-4 sm:p-6 bg-white border-t border-stone-100">
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask about climate change in Bangladesh..."
            className="w-full p-4 pr-14 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all shadow-inner bg-stone-50"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:hover:bg-emerald-600 transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button 
            onClick={() => setInput("What are the risks for Bangladesh?")}
            className="text-xs bg-stone-100 hover:bg-stone-200 text-stone-600 px-3 py-1.5 rounded-full transition-colors flex items-center gap-1"
          >
            <AlertTriangle className="w-3 h-3" />
            Risks for Bangladesh
          </button>
          <button 
            onClick={() => setInput("How much has CO2 increased?")}
            className="text-xs bg-stone-100 hover:bg-stone-200 text-stone-600 px-3 py-1.5 rounded-full transition-colors flex items-center gap-1"
          >
            <Droplets className="w-3 h-3" />
            CO₂ Increase
          </button>
          <button 
            onClick={() => setInput("What can I do to help?")}
            className="text-xs bg-stone-100 hover:bg-stone-200 text-stone-600 px-3 py-1.5 rounded-full transition-colors flex items-center gap-1"
          >
            <Info className="w-3 h-3" />
            How to help
          </button>
        </div>
      </footer>
    </div>
  );
}
