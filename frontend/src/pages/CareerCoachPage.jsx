import { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";
import {
  Archive,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FilePlus2,
  FileUp,
  MessageSquare,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Square,
  Trash2,
  User
} from "lucide-react";
import { toast } from "sonner";

const TypingAnimation = () => (
  <div className="flex items-center gap-1.5 py-1 px-2">
    <motion.span
      animate={{ opacity: [0.4, 1, 0.4], y: [0, -4, 0] }}
      transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut" }}
      className="h-2 w-2 rounded-full bg-cyan-300"
    />
    <motion.span
      animate={{ opacity: [0.4, 1, 0.4], y: [0, -4, 0] }}
      transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut", delay: 0.15 }}
      className="h-2 w-2 rounded-full bg-cyan-300"
    />
    <motion.span
      animate={{ opacity: [0.4, 1, 0.4], y: [0, -4, 0] }}
      transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
      className="h-2 w-2 rounded-full bg-cyan-300"
    />
  </div>
);

const mapServerMessages = (serverMessages = []) =>
  serverMessages.map((msg, idx) => ({
    id: msg._id || `srv-${idx}-${Date.now()}`,
    type: msg.role === "user" ? "user" : "bot",
    text: msg.content || "",
    fullText: msg.content || "",
    actions: msg.actions || [],
    citations: msg.citations || [],
    retrieval: msg.retrieval || "",
    timestamp: msg.createdAt || new Date().toISOString()
  }));

const WELCOME_MESSAGE = {
  id: "msg-welcome",
  type: "bot",
  text: "Hello! I'm your CareerIntelix AI Coach. Ask me anything about resumes, readiness gaps, interviews, or career development.",
  timestamp: new Date().toISOString()
};

export default function CareerCoachPage() {
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState("");
  const [threadSearch, setThreadSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [kbOpen, setKbOpen] = useState(false);
  const [kbDocs, setKbDocs] = useState([]);
  const [kbTitle, setKbTitle] = useState("");
  const [kbText, setKbText] = useState("");
  const [kbUrl, setKbUrl] = useState("");
  const [kbSaving, setKbSaving] = useState(false);
  const [kbUploading, setKbUploading] = useState(false);
  const [kbReindexing, setKbReindexing] = useState(false);
  const messagesEndRef = useRef(null);
  const streamTimerRef = useRef(null);
  const abortControllerRef = useRef(null);

  const quickPrompts = [
    { label: "Summary Optimizer", text: "Improve my resume summary for a high-growth tech startup" },
    { label: "Google Prep Guide", text: "Prepare a STAR mock roadmap for technical interviews" },
    { label: "Skill Accelerator", text: "What target skills should I prioritize based on my current gaps?" },
    { label: "Accomplishment Metrics", text: "How do I strengthen impact metrics in my Projects bullets without fabricating numbers?" }
  ];

  const activeChat = useMemo(
    () => chats.find((chat) => chat.id === activeChatId),
    [chats, activeChatId]
  );

  const filteredChats = useMemo(() => {
    const query = threadSearch.trim().toLowerCase();
    return chats
      .filter((chat) => (showArchived ? true : !chat.archived))
      .filter((chat) => {
        if (!query) return true;
        return (
          String(chat.title || "").toLowerCase().includes(query) ||
          String(chat.lastMessagePreview || "").toLowerCase().includes(query)
        );
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [chats, showArchived, threadSearch]);

  const messages = useMemo(() => activeChat?.messages || [], [activeChat]);

  const saveChats = (nextChats) => {
    setChats(nextChats);
    try {
      localStorage.setItem("career_copilot_chats", JSON.stringify(nextChats));
    } catch {
      // Ignore storage quota issues
    }
  };

  const saveChatsWith = (updater) => {
    setChats((prev) => {
      const nextChats = updater(prev);
      try {
        localStorage.setItem("career_copilot_chats", JSON.stringify(nextChats));
      } catch {
        // Ignore storage quota issues
      }
      return nextChats;
    });
  };

  const createNewChat = async () => {
    const defaultTitle = `Career Thread ${chats.length + 1}`;
    try {
      const { data } = await api.post("/coach/threads", { title: defaultTitle });
      if (data?.thread?._id) {
        const created = {
          id: data.thread._id,
          title: data.thread.title,
          isServerThread: true,
          archived: false,
          pinned: false,
          messages: [{ ...WELCOME_MESSAGE, id: `welcome-${Date.now()}`, timestamp: new Date().toISOString() }]
        };
        saveChatsWith((prev) => [created, ...prev]);
        setActiveChatId(created.id);
        toast.success("New server-backed career thread created");
        return;
      }
    } catch {
      // Fall back cleanly when running offline/mocked
    }

    const newChat = {
      id: String(Date.now()),
      title: defaultTitle,
      isServerThread: false,
      messages: [{ ...WELCOME_MESSAGE, id: `msg-${Date.now()}`, timestamp: new Date().toISOString() }]
    };
    saveChatsWith((prev) => [newChat, ...prev]);
    setActiveChatId(newChat.id);
    toast.success("New career mentor thread created!");
  };

  const updateChatMessages = (chatId, nextMessages) => {
    saveChatsWith((prev) =>
      prev.map((chat) => (chat.id === chatId ? { ...chat, messages: nextMessages } : chat))
    );
  };

  const selectChat = async (chat) => {
    setActiveChatId(chat.id);
    if (chat.isServerThread && !chat.messagesLoaded) {
      try {
        const { data } = await api.get(`/coach/threads/${chat.id}/messages`);
        const loaded = mapServerMessages(data?.messages || []);
        saveChatsWith((prev) =>
          prev.map((item) =>
            item.id === chat.id
              ? {
                  ...item,
                  messagesLoaded: true,
                  messages: loaded.length ? loaded : [{ ...WELCOME_MESSAGE, id: `welcome-${chat.id}` }]
                }
              : item
          )
        );
      } catch {
        // Keep existing preview messages if fetch fails
      }
    }
  };

  const renameChat = async (chatId) => {
    const target = chats.find((chat) => chat.id === chatId);
    const current = target?.title || "Career Thread";
    const title = window.prompt("Rename chat thread", current);
    if (!title || !title.trim()) return;
    if (target?.isServerThread) {
      try {
        await api.patch(`/coach/threads/${chatId}`, { title: title.trim() });
      } catch {
        toast.error("Failed to rename server thread");
        return;
      }
    }
    saveChatsWith((prev) => prev.map((chat) => (chat.id === chatId ? { ...chat, title: title.trim() } : chat)));
    toast.success("Thread renamed successfully!");
  };

  const togglePinChat = async (chatId) => {
    const target = chats.find((c) => c.id === chatId);
    if (!target) return;
    const nextPinned = !target.pinned;
    if (target.isServerThread) {
      try {
        await api.patch(`/coach/threads/${chatId}`, { pinned: nextPinned });
      } catch {
        toast.error("Failed to update pin");
        return;
      }
    }
    saveChatsWith((prev) => prev.map((c) => (c.id === chatId ? { ...c, pinned: nextPinned } : c)));
  };

  const toggleArchiveChat = async (chatId) => {
    const target = chats.find((c) => c.id === chatId);
    if (!target) return;
    const nextArchived = !target.archived;
    if (target.isServerThread) {
      try {
        await api.patch(`/coach/threads/${chatId}`, { archived: nextArchived });
      } catch {
        toast.error("Failed to update archive state");
        return;
      }
    }
    saveChatsWith((prev) => prev.map((c) => (c.id === chatId ? { ...c, archived: nextArchived } : c)));
    toast.info(nextArchived ? "Thread archived" : "Thread restored");
  };

  const deleteChat = async (chatId) => {
    const target = chats.find((chat) => chat.id === chatId);
    if (target?.isServerThread) {
      try {
        await api.delete(`/coach/threads/${chatId}`);
      } catch {
        // Continue local removal if offline
      }
    }
    const remaining = chats.filter((chat) => chat.id !== chatId);
    saveChats(remaining);
    if (activeChatId === chatId) {
      if (remaining[0]) {
        setActiveChatId(remaining[0].id);
      } else {
        await createNewChat();
      }
    }
    toast.info("Career thread deleted");
  };

  const exportChat = () => {
    if (!activeChat) return;
    const payload = {
      title: activeChat.title,
      messages: activeChat.messages
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${activeChat.title.replace(/\s+/g, "-").toLowerCase()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Career thread exported successfully!");
  };

  const handleCopyMessage = async (msg) => {
    try {
      await navigator.clipboard.writeText(msg.fullText || msg.text || "");
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(""), 1500);
    } catch {
      toast.error("Clipboard copy unavailable");
    }
  };

  const stopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (streamTimerRef.current) {
      clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setStreaming(false);
    setLoading(false);
  };

  const renderInlineMarkdown = (text) => {
    const tokens = String(text || "").split(/(\*\*[^*]+?\*\*|`[^`]+?`)/g);
    return (
      <span>
        {tokens.map((part, idx) => {
          if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return (
              <strong key={idx} className="text-cyan-300 font-bold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
            return (
              <code key={idx} className="bg-slate-950/80 px-1.5 py-0.5 rounded text-xs text-indigo-300 font-mono">
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </span>
    );
  };

  const renderMarkdown = (text) => {
    const lines = String(text || "").split("\n");
    const listItems = [];
    const blocks = [];

    lines.forEach((line, index) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        listItems.push(
          <li key={`li-${index}`} className="text-sm text-slate-100 flex items-start gap-2">
            <span className="text-cyan-300 mt-1 flex-shrink-0">•</span>
            <span>{renderInlineMarkdown(trimmed.replace(/^[-*]\s+/, ""))}</span>
          </li>
        );
      } else {
        if (listItems.length) {
          blocks.push(
            <ul key={`ul-${index}`} className="mb-3 pl-2 space-y-2">
              {listItems.splice(0)}
            </ul>
          );
        }
        if (trimmed) {
          blocks.push(
            <p key={`p-${index}`} className="text-sm leading-relaxed text-slate-200 mb-3">
              {renderInlineMarkdown(trimmed)}
            </p>
          );
        }
      }
    });

    if (listItems.length) {
      blocks.push(
        <ul key="ul-last" className="mb-3 pl-2 space-y-2">
          {listItems}
        </ul>
      );
    }

    return blocks;
  };

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      let localChats = [];
      const stored = localStorage.getItem("career_copilot_chats");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) localChats = parsed;
        } catch {
          localStorage.removeItem("career_copilot_chats");
        }
      }

      try {
        const [threadsRes, histRes, docsRes] = await Promise.all([
          api.get("/coach/threads", { params: { archived: true } }).catch(() => ({ data: { threads: null } })),
          api.get("/coach/history").catch(() => ({ data: { messages: [] } })),
          api.get("/knowledge/documents").catch(() => ({ data: { documents: [] } }))
        ]);

        if (!active) return;

        if (Array.isArray(docsRes.data?.documents)) {
          setKbDocs(docsRes.data.documents);
        }

        const serverThreads = Array.isArray(threadsRes.data?.threads) ? threadsRes.data.threads : [];
        if (serverThreads.length > 0) {
          const formattedThreads = serverThreads.map((t) => ({
            id: t._id,
            title: t.title,
            archived: Boolean(t.archived),
            pinned: Boolean(t.pinned),
            lastMessagePreview: t.lastMessagePreview || "",
            isServerThread: true,
            messagesLoaded: false,
            messages: [{ ...WELCOME_MESSAGE, id: `welcome-${t._id}` }]
          }));

          const first = formattedThreads[0];
          try {
            const firstMsgs = await api.get(`/coach/threads/${first.id}/messages`);
            if (!active) return;
            const mapped = mapServerMessages(firstMsgs.data?.messages || []);
            first.messagesLoaded = true;
            if (mapped.length) first.messages = mapped;
          } catch {
            // Keep default welcome message
          }

          saveChats(formattedThreads);
          setActiveChatId(first.id);
          return;
        }

        const serverMsgs = Array.isArray(histRes.data?.messages) ? histRes.data.messages : [];
        if (serverMsgs.length > 0) {
          const syncedThread = {
            id: "server-synced-thread",
            title: "Synced Career History",
            messages: mapServerMessages(serverMsgs)
          };
          const merged = [
            syncedThread,
            ...localChats.filter((c) => c.id !== "server-synced-thread")
          ];
          saveChats(merged);
          setActiveChatId(syncedThread.id);
          return;
        }
      } catch {
        // Fallback to local thread below
      }

      if (!active) return;
      if (localChats.length > 0) {
        setChats(localChats);
        setActiveChatId(localChats[0]?.id || "");
        return;
      }

      const initial = [
        {
          id: String(Date.now()),
          title: "Welcome Thread",
          messages: [{ ...WELCOME_MESSAGE, id: `msg-${Date.now()}`, timestamp: new Date().toISOString() }]
        }
      ];
      saveChats(initial);
      setActiveChatId(initial[0].id);
    };

    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current) clearInterval(streamTimerRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (e, overrideMessage) => {
    if (e) e.preventDefault();
    if ((!inputValue.trim() && !overrideMessage) || loading || !activeChatId) return;

    const userMessage = overrideMessage || inputValue.trim();
    setInputValue("");
    setError("");

    const userMsg = {
      id: Date.now(),
      type: "user",
      text: userMessage,
      timestamp: new Date().toISOString()
    };

    const currentMessages = [...messages, userMsg];
    updateChatMessages(activeChatId, currentMessages);
    setLoading(true);

    if (activeChat?.isServerThread && typeof window.fetch === "function") {
      const botId = `msg-${Date.now() + 1}`;
      const botMsg = {
        id: botId,
        type: "bot",
        text: "",
        fullText: "",
        actions: [],
        citations: [],
        sources: [],
        retrieval: "",
        timestamp: new Date().toISOString()
      };
      updateChatMessages(activeChatId, [...currentMessages, botMsg]);

      const controller = new window.AbortController();
      abortControllerRef.current = controller;
      setStreaming(true);

      try {
        const baseUrl = api.defaults?.baseURL || "/api";
        const token = localStorage.getItem("career_copilot_token") || "";
        const response = await fetch(`${baseUrl}/coach/threads/${activeChatId}/stream`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({ message: userMessage }),
          signal: controller.signal
        });

        if (response.ok && response.body?.getReader) {
          const reader = response.body.getReader();
          const decoder = new window.TextDecoder();
          let buffer = "";
          let accumulatedText = "";

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const events = buffer.split("\n\n");
            buffer = events.pop() || "";

            for (const block of events) {
              const eventLine = block.split("\n").find((l) => l.startsWith("event:"));
              const dataLine = block.split("\n").find((l) => l.startsWith("data:"));
              if (!eventLine || !dataLine) continue;
              const eventName = eventLine.replace("event:", "").trim();
              const parsed = JSON.parse(dataLine.replace("data:", "").trim());

              if (eventName === "meta") {
                saveChatsWith((prev) =>
                  prev.map((chat) =>
                    chat.id !== activeChatId
                      ? chat
                      : {
                          ...chat,
                          messages: chat.messages.map((m) =>
                            m.id === botId
                              ? { ...m, retrieval: parsed.retrieval || "", sources: parsed.sources || [] }
                              : m
                          )
                        }
                  )
                );
              } else if (eventName === "chunk") {
                accumulatedText += parsed.text || "";
                saveChatsWith((prev) =>
                  prev.map((chat) =>
                    chat.id !== activeChatId
                      ? chat
                      : {
                          ...chat,
                          messages: chat.messages.map((m) =>
                            m.id === botId ? { ...m, text: accumulatedText, fullText: accumulatedText } : m
                          )
                        }
                  )
                );
              } else if (eventName === "done") {
                const finalAnswer = parsed.answer || accumulatedText;
                saveChatsWith((prev) =>
                  prev.map((chat) =>
                    chat.id !== activeChatId
                      ? chat
                      : {
                          ...chat,
                          lastMessagePreview: finalAnswer.slice(0, 120),
                          messages: chat.messages.map((m) =>
                            m.id === botId
                              ? {
                                  ...m,
                                  text: finalAnswer,
                                  fullText: finalAnswer,
                                  actions: parsed.actions || [],
                                  citations: parsed.citations || [],
                                  sources: parsed.sources || m.sources || [],
                                  retrieval: parsed.retrieval || m.retrieval || ""
                                }
                              : m
                          )
                        }
                  )
                );
              } else if (eventName === "error") {
                throw new Error(parsed.message || "Streaming error");
              }
            }
          }
          setStreaming(false);
          setLoading(false);
          abortControllerRef.current = null;
          return;
        }
      } catch (err) {
        setStreaming(false);
        abortControllerRef.current = null;
        if (err?.name === "AbortError") {
          setLoading(false);
          toast.info("Generation stopped");
          return;
        }
        setError(err.message || "Failed to stream response from coach");
        saveChatsWith((prev) =>
          prev.map((chat) =>
            chat.id !== activeChatId
              ? chat
              : {
                  ...chat,
                  messages: [
                    ...currentMessages,
                    {
                      id: `err-${Date.now()}`,
                      type: "error",
                      text: err.message || "Sorry, I encountered an error. Please try again.",
                      timestamp: new Date().toISOString()
                    }
                  ]
                }
          )
        );
        setLoading(false);
        return;
      }
    }

    try {
      const { data } = await api.post("/coach/chat", {
        message: userMessage,
        ...(activeChat?.isServerThread ? { threadId: activeChatId } : {})
      });
      const fullText = data.result?.answer || "I couldn't generate a response. Please try again.";
      const botMsg = {
        id: `msg-${Date.now() + 1}`,
        type: "bot",
        text: "",
        fullText,
        actions: data.result?.actions || [],
        citations: data.result?.citations || [],
        sources: data.result?.sources || [],
        retrieval: data.result?.retrieval || "",
        timestamp: new Date().toISOString()
      };

      const nextMessages = [...currentMessages, botMsg];
      updateChatMessages(activeChatId, nextMessages);

      if (streamTimerRef.current) clearInterval(streamTimerRef.current);
      let currentIndex = 0;
      streamTimerRef.current = setInterval(() => {
        currentIndex += 3;
        updateChatMessages(
          activeChatId,
          nextMessages.map((msg) => {
            if (msg.id !== botMsg.id) return msg;
            return { ...msg, text: fullText.slice(0, currentIndex) };
          })
        );
        if (currentIndex >= fullText.length) {
          clearInterval(streamTimerRef.current);
        }
      }, 15);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to get response from coach");
      const errorMsg = {
        id: `msg-${Date.now() + 1}`,
        type: "error",
        text: "Sorry, I encountered an error. Please try again.",
        timestamp: new Date().toISOString()
      };
      updateChatMessages(activeChatId, [...currentMessages, errorMsg]);
    } finally {
      setStreaming(false);
      setLoading(false);
    }
  };

  const clearHistory = async () => {
    if (!activeChatId) return;
    try {
      await api.delete("/coach/history");
    } catch {
      // Allow local thread clear even if offline
    }
    updateChatMessages(activeChatId, [
      {
        id: `msg-${Date.now()}`,
        type: "bot",
        text: "Hello! I'm your CareerIntelix AI Coach. Server memory and thread history have been cleared.",
        timestamp: new Date().toISOString()
      }
    ]);
    setError("");
    toast.info("Coach history cleared");
  };

  const handleIngestDocument = async (e) => {
    e.preventDefault();
    if (!kbTitle.trim() || kbText.trim().length < 200) {
      toast.error("Please enter a title and at least 200 characters of note content for RAG indexing.");
      return;
    }
    setKbSaving(true);
    try {
      const { data } = await api.post("/knowledge/documents", {
        title: kbTitle.trim(),
        text: kbText.trim(),
        url: kbUrl.trim() || undefined
      });
      if (data.document) {
        setKbDocs((prev) => [data.document, ...prev]);
      } else {
        const refreshed = await api.get("/knowledge/documents");
        setKbDocs(refreshed.data?.documents || []);
      }
      setKbTitle("");
      setKbText("");
      setKbUrl("");
      toast.success("Knowledge note added for grounded RAG responses");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save knowledge document");
    } finally {
      setKbSaving(false);
    }
  };

  const handleDeleteDocument = async (documentId) => {
    try {
      await api.delete(`/knowledge/documents/${documentId}`);
      setKbDocs((prev) => prev.filter((doc) => doc.documentId !== documentId));
      toast.info("Knowledge document removed");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove knowledge document");
    }
  };

  const handleUploadKnowledgeFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const payload = new FormData();
    payload.append("document", file);
    setKbUploading(true);
    try {
      const { data } = await api.post("/knowledge/documents/upload", payload, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      if (data?.document) {
        setKbDocs((prev) => [data.document, ...prev]);
      }
      toast.success(`Indexed "${data?.document?.title || file.name}" for grounded RAG answers`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to index uploaded file");
    } finally {
      setKbUploading(false);
    }
  };

  const handleReindexKnowledge = async () => {
    setKbReindexing(true);
    try {
      const { data } = await api.post("/knowledge/reindex");
      const res = data?.result || {};
      toast.success(`Re-indexed ${res.updated || 0} of ${res.scanned || 0} chunks (${res.embeddingModel || "active model"})`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to re-index embeddings");
    } finally {
      setKbReindexing(false);
    }
  };

  const isSafeHttpUrl = (val) => /^https?:\/\//i.test(String(val || "").trim());

  return (
    <section className="min-h-[calc(100vh-140px)] flex flex-col text-white max-w-6xl mx-auto py-4">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="text-xs uppercase tracking-[0.25em] text-cyan-300 font-extrabold flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" /> CareerIntelix Mentoring
          </span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">CareerIntelix AI Coach</h1>
          <p className="mt-1 text-sm text-slate-400">
            Streaming multi-thread coach grounded in your resumes, readiness diagnostics, roadmap, and RAG notes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={createNewChat}
            className="flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-cyan-300 hover:bg-cyan-500/20 transition"
          >
            <Plus className="h-4 w-4" /> New thread
          </button>
          <button
            onClick={exportChat}
            className="flex items-center gap-2 rounded-xl border border-slate-500/30 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-300 hover:bg-white/5 transition"
          >
            <Download className="h-4 w-4" /> Export thread
          </button>
          <button
            onClick={clearHistory}
            className="flex items-center gap-2 rounded-xl border border-slate-500/30 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-300 hover:bg-white/5 transition"
          >
            <Trash2 className="h-4 w-4" /> Clear history
          </button>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div className="grid gap-6 lg:grid-cols-[295px_1fr] flex-1">
        <aside className="space-y-5 flex flex-col max-h-[680px] lg:max-h-[760px]">
          <div className="premium-card p-4 flex-1 overflow-y-auto space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-bold">
                Career Threads
              </p>
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                  showArchived
                    ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-300"
                    : "border-white/10 text-slate-400 hover:text-slate-200"
                }`}
              >
                {showArchived ? "All" : "Active"}
              </button>
            </div>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={threadSearch}
                onChange={(e) => setThreadSearch(e.target.value)}
                placeholder="Search threads..."
                aria-label="Search threads"
                className="w-full rounded-lg border border-white/10 bg-white/5 pl-8 pr-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400/40"
              />
            </div>

            <div className="space-y-2">
              {filteredChats.map((chat) => (
                <div
                  key={chat.id}
                  onClick={() => selectChat(chat)}
                  className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                    activeChatId === chat.id
                      ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.1)]"
                      : "border-white/5 bg-white/5 text-slate-400 hover:border-white/15"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold truncate">
                      <MessageSquare className="h-3.5 w-3.5 flex-shrink-0" />
                      {chat.pinned && <Pin className="h-3 w-3 text-amber-300 flex-shrink-0" />}
                      {chat.title}
                    </span>
                    <span className="text-[10px] rounded px-1.5 py-0.5 bg-slate-950/40 text-slate-500">
                      {chat.messages.length}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2.5 border-t border-white/5 pt-2 text-[10px]">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        renameChat(chat.id);
                      }}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-cyan-300 transition"
                    >
                      <Pencil className="h-3 w-3" /> Rename
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePinChat(chat.id);
                      }}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-amber-300 transition"
                    >
                      <Pin className="h-3 w-3" /> {chat.pinned ? "Unpin" : "Pin"}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleArchiveChat(chat.id);
                      }}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-indigo-300 transition"
                    >
                      <Archive className="h-3 w-3" /> {chat.archived ? "Unarchive" : "Archive"}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteChat(chat.id);
                      }}
                      className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 transition"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="premium-card p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold border-b border-white/10 pb-2">
              Mentor suggestions
            </p>
            <div className="space-y-1.5">
              {quickPrompts.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={(e) => sendMessage(e, p.text)}
                  disabled={loading}
                  className="w-full text-left rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-xs text-slate-300 hover:border-cyan-400/30 hover:bg-cyan-500/5 transition disabled:opacity-40"
                >
                  <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-cyan-300" />
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="premium-card p-4 space-y-3">
            <button
              type="button"
              onClick={() => setKbOpen((v) => !v)}
              className="w-full flex items-center justify-between text-left"
            >
              <span className="text-[10px] uppercase tracking-[0.2em] text-cyan-300 font-bold flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" /> Knowledge Base ({kbDocs.length})
              </span>
              {kbOpen ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
            </button>

            {kbOpen && (
              <div className="space-y-3 pt-2 border-t border-white/10">
                <form onSubmit={handleIngestDocument} className="space-y-2">
                  <input
                    type="text"
                    value={kbTitle}
                    onChange={(e) => setKbTitle(e.target.value)}
                    placeholder="Note title (e.g. System Design Checklist)"
                    className="w-full rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400/40"
                  />
                  <textarea
                    rows={3}
                    value={kbText}
                    onChange={(e) => setKbText(e.target.value)}
                    placeholder="Paste study notes or role rubric (min 200 chars)..."
                    className="w-full rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400/40"
                  />
                  <input
                    type="url"
                    value={kbUrl}
                    onChange={(e) => setKbUrl(e.target.value)}
                    placeholder="Optional reference URL (https://...)"
                    className="w-full rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400/40"
                  />
                  <button
                    type="submit"
                    disabled={kbSaving}
                    className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/30 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/30 disabled:opacity-50"
                  >
                    <FilePlus2 className="h-3.5 w-3.5" /> {kbSaving ? "Saving..." : "Add RAG Note"}
                  </button>
                </form>

                <div className="grid grid-cols-2 gap-2">
                  <label className="cursor-pointer flex items-center justify-center gap-1.5 rounded-lg border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-200 hover:bg-indigo-500/25">
                    <FileUp className="h-3.5 w-3.5" />
                    <span>{kbUploading ? "Indexing..." : "Upload PDF/DOCX/TXT"}</span>
                    <input
                      type="file"
                      accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                      className="hidden"
                      disabled={kbUploading}
                      onChange={handleUploadKnowledgeFile}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={kbReindexing}
                    onClick={handleReindexKnowledge}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-white/10 disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${kbReindexing ? "animate-spin" : ""}`} />
                    <span>{kbReindexing ? "Syncing..." : "Re-index Vectors"}</span>
                  </button>
                </div>

                {kbDocs.length > 0 && (
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pt-1">
                    {kbDocs.map((doc) => (
                      <div key={doc.documentId} className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-slate-950/50 px-2.5 py-1.5 text-[11px]">
                        <span className="truncate text-slate-300" title={doc.title}>
                          {doc.title} ({doc.chunks || 1} chunks)
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.documentId)}
                          aria-label={`Delete ${doc.title}`}
                          className="text-rose-400 hover:text-rose-300 flex-shrink-0"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        <div className="flex flex-col max-h-[680px] lg:max-h-[760px]">
          <div className="flex-1 overflow-y-auto mb-4 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 space-y-5 shadow-2xl relative scrollbar-thin">
            <AnimatePresence initial={false}>
              {messages.map((msg) => {
                const isUser = msg.type === "user";
                const isError = msg.type === "error";
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser && (
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/10 mt-0.5 flex-shrink-0">
                        CI
                      </div>
                    )}

                    <div
                      className={`max-w-[78%] rounded-3xl px-5 py-4 border ${
                        isUser
                          ? "bg-gradient-to-r from-cyan-400/20 to-indigo-500/10 border-cyan-400/30 text-cyan-50"
                          : isError
                          ? "bg-rose-950/20 border-rose-500/30 text-rose-100"
                          : "bg-slate-900/60 border-white/5 text-slate-100"
                      }`}
                    >
                      <div className="space-y-1.5">
                        {isUser || isError ? (
                          <p className="text-sm leading-relaxed">{msg.text}</p>
                        ) : (
                          renderMarkdown(msg.text || msg.fullText || "")
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/5 pt-2 text-[9px] uppercase tracking-wider text-slate-500 font-bold">
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        <div className="flex items-center gap-2">
                          {!isUser && !isError && (
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg)}
                              aria-label="Copy response"
                              className="inline-flex items-center gap-1 text-slate-400 hover:text-cyan-300"
                            >
                              {copiedId === msg.id ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                              {copiedId === msg.id ? "Copied" : "Copy"}
                            </button>
                          )}
                          <span>{isUser ? "Candidate Profile" : "AI Career Mentor"}</span>
                        </div>
                      </div>

                      {!isUser && (msg.sources?.length > 0 || msg.citations?.length > 0) && (
                        <div className="mt-4 space-y-2 border-t border-white/5 pt-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Grounding sources {msg.retrieval ? `(${msg.retrieval})` : ""}
                          </p>
                          {msg.citations?.map((citation, idx) => (
                            <p key={`cite-${idx}`} className="text-xs text-slate-300">
                              <span className="font-bold text-cyan-300">[{citation.source || idx + 1}]</span>{" "}
                              {isSafeHttpUrl(citation.url) ? (
                                <a href={citation.url} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted">
                                  {citation.title}
                                </a>
                              ) : (
                                citation.title
                              )}
                              {citation.quote ? <span className="text-slate-400"> — “{citation.quote}”</span> : null}
                            </p>
                          ))}
                          {!msg.citations?.length &&
                            msg.sources.slice(0, 4).map((source, idx) => (
                              <p key={`src-${idx}`} className="text-xs text-slate-400">
                                • {source.title} {source.kind ? `(${source.kind})` : ""}
                              </p>
                            ))}
                        </div>
                      )}

                      {!isUser && msg.actions && msg.actions.length > 0 && (
                        <div className="mt-4 space-y-2 border-t border-cyan-500/20 pt-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Suggested Action Roadmap</p>
                          {msg.actions.map((action, idx) => (
                            <p key={idx} className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed">
                              <span className="text-cyan-300 mt-0.5 font-bold">→</span>
                              <span>{action}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/10 text-cyan-300 font-black text-xs mt-0.5 flex-shrink-0">
                        <User className="h-4.5 w-4.5" />
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {loading && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start gap-3"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 font-black text-xs mt-0.5">
                    CI
                  </div>
                  <div className="rounded-3xl border border-white/5 bg-slate-900/60 p-4 flex items-center gap-3">
                    <TypingAnimation />
                    {streaming && (
                      <button
                        type="button"
                        onClick={stopStreaming}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
                      >
                        <Square className="h-3 w-3" /> Stop Generating
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={sendMessage} className="flex gap-3">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask about resumes formatting, target checklists, panel reviews..."
              disabled={loading || !activeChatId}
              className="flex-1 rounded-2xl border border-white/15 bg-white/5 px-5 py-4 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/40 focus:ring-1 focus:ring-cyan-400/30 disabled:opacity-40"
            />
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              type="submit"
              disabled={loading || !inputValue.trim() || !activeChatId}
              className="rounded-2xl bg-cyan-500/20 border border-cyan-400/40 px-5 py-4 text-cyan-300 hover:bg-cyan-500/35 transition disabled:opacity-40 disabled:pointer-events-none"
            >
              <Send className="h-5 w-5" />
            </motion.button>
          </form>
        </div>
      </div>
    </section>
  );
}
