import { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Send,
  Brain,
  Mic,
  Search,
  FileText,
  MoreHorizontal,
  Folder,
  Trash2,
  Upload,
  HelpCircle,
  Compass,
  Sparkles,
  History,
  Settings,
  Sun,
  Moon,
  CheckCircle,
  Loader2,
  ArrowRight,
  Menu,
  ChevronDown,
  X,
  MessageSquare,
  Sliders,
  Play
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import './App.css';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

function App() {
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false); // Always start fresh
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([]); // Always start with empty chat
  const [isAsking, setIsAsking] = useState(false);
  const [theme, setTheme] = useState('dark');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' or 'work'
  const [searchQuery, setSearchQuery] = useState('');
  const [thinkMode, setThinkMode] = useState(true);
  const [voiceActive, setVoiceActive] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Sequential thinking ticker state
  const THINK_STEPS = [
    'Searching document vector store for relevant chunks...',
    'Analyzing semantic similarities with Groq embeddings...',
    'Synthesizing response based on retrieved facts...'
  ];
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [stepVisible, setStepVisible] = useState(true);
  const thinkTickerRef = useRef(null);
  const [showThinkingProcess, setShowThinkingProcess] = useState(false);

  // Library/Recent Files State (sidebar history — no file active on start)
  const [uploadedFiles, setUploadedFiles] = useState([
    { name: 'kaviyarasu_web.pdf', date: 'Yesterday', chunks: 24, size: '1.2 MB' },
    { name: 'financial_report_2026.xlsx', date: '2 days ago', chunks: 45, size: '840 KB' },
    { name: 'student_database.csv', date: '3 days ago', chunks: 12, size: '240 KB' }
  ]);
  const [activeFile, setActiveFile] = useState(null); // No file active on startup

  // RAG Workspace parameter states (for the 'Work' tab settings panel)
  const [ragK, setRagK] = useState(4);
  const [chunkSize, setChunkSize] = useState(1000);
  const [chunkOverlap, setChunkOverlap] = useState(100);
  const [systemPrompt, setSystemPrompt] = useState('You are StudyBot AI, a helpful, precise RAG assistant. Answer questions based only on the uploaded documents.');

  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);

  // Sync theme with body classes
  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.remove('light-mode');
    }
  }, [theme]);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isAsking]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const startNewChat = () => {
    setChatHistory([]);
    setActiveFile(null);
    setUploadSuccess(false);
  };

  // Switch active document context from sidebar
  const handleSelectFile = (selected) => {
    setActiveFile(selected);
    setUploadSuccess(true);
    setChatHistory([{ type: 'system', text: `🔄 Switched document context to "${selected.name}". Ready for questions.` }]);
  };

  // Delete document context
  const handleDeleteFile = (e, filename) => {
    e.stopPropagation();
    const updated = uploadedFiles.filter(f => f.name !== filename);
    setUploadedFiles(updated);
    if (activeFile && activeFile.name === filename) {
      if (updated.length > 0) {
        setActiveFile(updated[0]);
        setUploadSuccess(true);
        setChatHistory([{ type: 'system', text: `🔄 Context switched to "${updated[0].name}".` }]);
      } else {
        setActiveFile(null);
        setUploadSuccess(false);
        setChatHistory([{ type: 'system', text: '⚠️ No files active. Please upload a PDF, Excel, or CSV.' }]);
      }
    }
  };

  // Immediate file upload trigger
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      autoUpload(selected);
    }
  };

  const autoUpload = async (fileToUpload) => {
    setIsUploading(true);
    setUploadSuccess(false);

    const formData = new FormData();
    formData.append('file', fileToUpload);

    try {
      setChatHistory(prev => [...prev, { type: 'system', text: `🔄 Uploading and processing "${fileToUpload.name}"...` }]);

      const response = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Upload failed');
      }

      const data = await response.json();

      // Calculate mock sizing/chunks based on file properties
      const newFileObj = {
        name: fileToUpload.name,
        date: 'Just now',
        chunks: data.message ? parseInt(data.message.match(/\d+/)) || 15 : 15,
        size: `${(fileToUpload.size / (1024 * 1024)).toFixed(2)} MB`
      };

      setUploadedFiles(prev => [newFileObj, ...prev]);
      setActiveFile(newFileObj);
      setUploadSuccess(true);
      setChatHistory(prev => [
        ...prev,
        { type: 'system', text: `✅ "${fileToUpload.name}" processed successfully! Asking questions is now enabled.` }
      ]);
    } catch (error) {
      setChatHistory(prev => [...prev, { type: 'system', text: `❌ Upload Failed: ${error.message}` }]);
    } finally {
      setIsUploading(false);
      setFile(null);
    }
  };

  // Web Speech API Voice Dictation
  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser. Please use Chrome.");
      return;
    }

    if (voiceActive) {
      setVoiceActive(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => {
      setVoiceActive(true);
    };

    recognition.onerror = () => {
      setVoiceActive(false);
    };

    recognition.onend = () => {
      setVoiceActive(false);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuestion(prev => (prev + ' ' + transcript).trim());
    };

    recognition.start();
  };

  // Handles asking a question
  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!question.trim() || isAsking) return;

    const currentQuestion = question;
    setQuestion('');
    setChatHistory(prev => [...prev, { type: 'user', text: currentQuestion }]);
    setIsAsking(true);

    // Start sequential thinking ticker animation
    setActiveStepIdx(0);
    setStepVisible(true);
    if (thinkTickerRef.current) clearInterval(thinkTickerRef.current);
    if (thinkMode) {
      thinkTickerRef.current = setInterval(() => {
        // Fade out current step
        setStepVisible(false);
        setTimeout(() => {
          // Advance to next step and fade in
          setActiveStepIdx(prev => (prev + 1) % THINK_STEPS.length);
          setStepVisible(true);
        }, 400);
      }, 1400);
    }

    try {

      const response = await fetch(`${API_BASE}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: currentQuestion }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Failed to retrieve response');
      }

      const data = await response.json();

      // Stop ticker and clear
      if (thinkTickerRef.current) clearInterval(thinkTickerRef.current);
      setStepVisible(false);

      setChatHistory(prev => [
        ...prev,
        {
          type: 'ai',
          text: data.answer,
          thoughtSteps: thinkMode ? true : false
        }
      ]);
    } catch (error) {
      if (thinkTickerRef.current) clearInterval(thinkTickerRef.current);
      setStepVisible(false);
      setChatHistory(prev => [...prev, { type: 'system', text: `❌ Error: ${error.message}` }]);
    } finally {
      setIsAsking(false);
    }
  };

  // Filter sidebar files based on query
  const filteredFiles = uploadedFiles.filter(f =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="app-layout">
      {/* SIDEBAR */}
      <aside className={`sidebar ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <Sparkles size={20} className="text-primary" />
            <span>StudyBot Go</span>
          </div>
          <div className="sidebar-actions">
            <button
              className="btn-sidebar-icon"
              onClick={() => setIsSidebarCollapsed(true)}
              title="Close Sidebar"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>

        {/* NEW CHAT BUTTON */}
        <button className="btn-new-chat" onClick={startNewChat}>
          <div className="btn-new-chat-left">
            <MessageSquare size={16} />
            <span>New chat</span>
          </div>
          <Plus size={16} />
        </button>

        {/* SIDEBAR NAVIGATION ITEMS */}
        <div className="sidebar-nav">
          {/* CHAT HISTORY (DOCUMENT CONTEXT HISTORY) */}
          <div className="sidebar-section">
            <div className="sidebar-section-title">
              <span>Chat History</span>
              <History size={12} />
            </div>

            {/* Search Files Box */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--panel-border)',
              borderRadius: '10px',
              padding: '0.55rem 0.8rem',
              margin: '0.4rem 0.8rem 0.8rem 0.8rem',
              transition: 'border-color 0.2s, background 0.2s'
            }}>
              <Search size={16} style={{ color: 'var(--text-secondary)' }} />
              <input
                type="text"
                placeholder="Search history..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.88rem',
                  color: 'white',
                  paddingLeft: '0.6rem',
                  width: '100%'
                }}
              />
            </div>

            {filteredFiles.length === 0 ? (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', padding: '0.5rem 1rem', fontStyle: 'italic' }}>
                No documents in history
              </div>
            ) : (
              filteredFiles.map((fileItem, idx) => (
                <div
                  key={idx}
                  className={`sidebar-item ${activeFile && activeFile.name === fileItem.name ? 'active' : ''}`}
                  onClick={() => handleSelectFile(fileItem)}
                >
                  <FileText size={16} style={{ color: '#60a5fa' }} />
                  <span className="sidebar-item-text" title={fileItem.name}>{fileItem.name}</span>
                  <button
                    style={{ color: 'var(--text-secondary)', padding: '0.1rem' }}
                    onClick={(e) => handleDeleteFile(e, fileItem.name)}
                    title="Remove history"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* USER PROFILE INFO SECTION */}
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-profile-details">
              <div className="user-avatar">KV</div>
              <div className="user-info">
                <span className="user-name">kaviyarasan V</span>
                <span className="user-role">/ Go</span>
              </div>
            </div>
            <div className="user-profile-actions">
              <button onClick={toggleTheme} style={{ padding: '0.2rem' }} title="Toggle Theme">
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <main className="main-content">

        {/* COLLAPSED SIDEBAR BUTTON (Floating header element) */}
        {isSidebarCollapsed && (
          <button
            onClick={() => setIsSidebarCollapsed(false)}
            style={{
              position: 'absolute',
              top: '1rem',
              left: '1rem',
              zIndex: 100,
              padding: '0.5rem',
              background: 'var(--sidebar-bg)',
              border: '1px solid var(--panel-border)',
              borderRadius: '8px',
              color: 'var(--text-primary)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
            }}
            title="Expand Sidebar"
          >
            <Menu size={18} />
          </button>
        )}

        {/* HEADER */}
        <header className="main-header" style={{ paddingLeft: isSidebarCollapsed ? '4rem' : '1.5rem' }}>
          <div className="header-left-actions">
            <div className="segment-tabs">
              <div
                className={`tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
                onClick={() => setActiveTab('chat')}
              >
                Chat
              </div>
              <div
                className={`tab-btn ${activeTab === 'work' ? 'active' : ''}`}
                onClick={() => setActiveTab('work')}
              >
                Work
              </div>
            </div>
          </div>

          <div className="header-right-actions">
            <button
              className={`btn-sidebar-icon ${settingsOpen ? 'active' : ''}`}
              title="Settings"
              onClick={() => setSettingsOpen(prev => !prev)}
            >
              <Settings size={18} />
            </button>
          </div>
        </header>

        {/* SETTINGS PANEL — slide in from right */}
        {settingsOpen && (
          <div style={{
            position: 'absolute',
            top: '61px',
            right: 0,
            width: '280px',
            height: 'calc(100% - 61px)',
            background: 'var(--sidebar-bg)',
            borderLeft: '1px solid var(--panel-border)',
            zIndex: 200,
            display: 'flex',
            flexDirection: 'column',
            gap: '0',
            overflowY: 'auto',
            animation: 'slideInRight 0.22s cubic-bezier(0.4,0,0.2,1)'
          }}>
            {/* Header */}
            <div style={{
              padding: '1rem 1.2rem',
              borderBottom: '1px solid var(--panel-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Settings</span>
              <button
                onClick={() => setSettingsOpen(false)}
                style={{ color: 'var(--text-secondary)', padding: '0.2rem' }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Settings items */}
            <div style={{ display: 'flex', flexDirection: 'column', padding: '0.5rem' }}>

              {/* Theme */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '0.9rem 0.8rem', borderRadius: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                  {theme === 'dark' ? <Sun size={16} style={{ color: '#facc15' }} /> : <Moon size={16} style={{ color: '#818cf8' }} />}
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>Theme</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{theme === 'dark' ? 'Dark mode' : 'Light mode'}</div>
                  </div>
                </div>
                <button
                  onClick={toggleTheme}
                  style={{
                    width: '42px', height: '24px', borderRadius: '99px',
                    background: theme === 'dark' ? '#2563eb' : '#e2e8f0',
                    position: 'relative', transition: 'background 0.2s'
                  }}
                >
                  <span style={{
                    position: 'absolute', top: '3px',
                    left: theme === 'dark' ? '21px' : '3px',
                    width: '18px', height: '18px', borderRadius: '50%',
                    background: 'white', transition: 'left 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                  }} />
                </button>
              </div>

              <div style={{ height: '1px', background: 'var(--panel-border)', margin: '0 0.8rem' }} />

              {/* Think Mode */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '0.9rem 0.8rem', borderRadius: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                  <Brain size={16} style={{ color: thinkMode ? '#2563eb' : 'var(--text-secondary)' }} />
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>Think Mode</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Show RAG reasoning steps</div>
                  </div>
                </div>
                <button
                  onClick={() => setThinkMode(prev => !prev)}
                  style={{
                    width: '42px', height: '24px', borderRadius: '99px',
                    background: thinkMode ? '#2563eb' : 'rgba(255,255,255,0.1)',
                    position: 'relative', transition: 'background 0.2s'
                  }}
                >
                  <span style={{
                    position: 'absolute', top: '3px',
                    left: thinkMode ? '21px' : '3px',
                    width: '18px', height: '18px', borderRadius: '50%',
                    background: 'white', transition: 'left 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                  }} />
                </button>
              </div>

              <div style={{ height: '1px', background: 'var(--panel-border)', margin: '0 0.8rem' }} />

              {/* Sidebar */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '0.9rem 0.8rem', borderRadius: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                  <Menu size={16} style={{ color: 'var(--text-secondary)' }} />
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>Sidebar</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{isSidebarCollapsed ? 'Hidden' : 'Visible'}</div>
                  </div>
                </div>
                <button
                  onClick={() => setIsSidebarCollapsed(prev => !prev)}
                  style={{
                    width: '42px', height: '24px', borderRadius: '99px',
                    background: !isSidebarCollapsed ? '#2563eb' : 'rgba(255,255,255,0.1)',
                    position: 'relative', transition: 'background 0.2s'
                  }}
                >
                  <span style={{
                    position: 'absolute', top: '3px',
                    left: !isSidebarCollapsed ? '21px' : '3px',
                    width: '18px', height: '18px', borderRadius: '50%',
                    background: 'white', transition: 'left 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                  }} />
                </button>
              </div>

              <div style={{ height: '1px', background: 'var(--panel-border)', margin: '0 0.8rem' }} />

              {/* New Chat */}
              <button
                onClick={() => { startNewChat(); setSettingsOpen(false); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.7rem',
                  padding: '0.9rem 0.8rem', borderRadius: '8px',
                  width: '100%', textAlign: 'left',
                  transition: 'background 0.2s',
                  color: 'var(--text-primary)'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--sidebar-item-hover)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <MessageSquare size={16} style={{ color: 'var(--text-secondary)' }} />
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>New Chat</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Clear and start fresh</div>
                </div>
              </button>

            </div>
          </div>
        )}

        {/* MAIN PANEL CONTENT (SWITCHABLE VIA TABS) */}
        {activeTab === 'chat' ? (

          /* CHAT INTERFACE */
          <div className="chat-container">
            {chatHistory.length === 0 ? (
              <div className="greeting-container">
                <div className="greeting-logo">💡</div>
                <h2 className="greeting-title">What's on the agenda today?</h2>
                <p className="greeting-subtitle">
                  Upload a PDF, CSV, or Excel file using the plus icon, select a document context,
                  and ask anything to extract summaries or query details dynamically.
                </p>
              </div>
            ) : (
              <div className="messages-list">
                {chatHistory.map((msg, idx) => (
                  <div key={idx} className={`message-row ${msg.type}-row`}>

                    {/* AVATAR */}
                    {msg.type !== 'system' && (
                      <div className={`message-avatar ${msg.type}-avatar`}>
                        {msg.type === 'user' ? 'KV' : <Sparkles size={14} />}
                      </div>
                    )}

                    {/* BODY */}
                    <div className="message-body">

                      {/* Thinking Process — collapsed summary, click to expand */}
                      {msg.type === 'ai' && msg.thoughtSteps && (
                        <div className="thinking-box">
                          <div
                            className="thinking-header"
                            onClick={() => setShowThinkingProcess(!showThinkingProcess)}
                          >
                            <div className="thinking-header-left">
                              <Brain size={14} />
                              <span>Thinking Process</span>
                            </div>
                            <ChevronDown
                              size={12}
                              style={{
                                transform: showThinkingProcess ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 0.2s'
                              }}
                            />
                          </div>
                          {showThinkingProcess && (
                            <div className="thinking-steps">
                              {THINK_STEPS.map((step, i) => (
                                <div key={i} className="thinking-step done">
                                  <CheckCircle size={12} />
                                  <span>{step}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div className={`message-bubble ${msg.type === 'ai' ? 'markdown-bubble' : ''}`}>
                        {msg.type === 'ai' ? (
                          <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                            {msg.text}
                          </ReactMarkdown>
                        ) : (
                          msg.text
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {/* ASKING/WAITING INDICATOR */}
                {isAsking && (
                  <div className="message-row ai-row">
                    <div className="message-avatar ai-avatar">
                      <Sparkles size={14} />
                    </div>
                    <div className="message-body">
                      {thinkMode && (
                        <div className="thinking-box">
                          <div className="thinking-header-left">
                            <Brain size={14} style={{ animation: 'pulse 1.5s infinite' }} />
                            <span style={
                              {
                                opacity: stepVisible ? 1 : 0,
                                transform: stepVisible ? 'translateY(0)' : 'translateY(-6px)',
                                transition: 'opacity 0.35s ease, transform 0.35s ease',
                                fontSize: '0.8rem',
                                color: 'var(--text-secondary)',
                                marginLeft: '0.4rem'
                              }
                            }>
                              {THINK_STEPS[activeStepIdx]}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>
            )}

            {/* FLOATING ACTION INTERFACE BAR */}
            <div className="input-container">

              {/* Dynamic immediate upload notification popup */}
              {isUploading && (
                <div className="upload-status-toast">
                  <div className="upload-status-toast-progress"></div>
                  <span>Parsing and embedding data nodes...</span>
                </div>
              )}

              <form className="input-pill-wrapper" onSubmit={handleAskQuestion}>
                <div className="pill-upper-row">
                  {/* Plus Icon triggering hidden file explorer */}
                  <button
                    type="button"
                    className="pill-btn btn-plus"
                    onClick={() => fileInputRef.current.click()}
                    title="Upload CSV, Excel, or PDF document"
                  >
                    <Plus size={20} />
                  </button>
                  <input
                    type="file"
                    accept=".pdf,.xlsx,.csv"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />

                  {/* Bound Active Document Pill inside the bar */}
                  {activeFile && (
                    <div className="pill-file-badge" title={`Sized: ${activeFile.size}`}>
                      <FileText size={12} />
                      <span>{activeFile.name}</span>
                      <button
                        type="button"
                        onClick={() => setActiveFile(null)}
                        title="Deselect document context"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}

                  {/* Standard Search Query input bar */}
                  <input
                    type="text"
                    placeholder={activeFile ? `Ask anything about ${activeFile.name}...` : "Upload a document using '+' to start chatting..."}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    disabled={isAsking}
                    className="pill-input"
                  />

                  {/* Only Voice + Send buttons */}
                  <div className="pill-controls">
                    <button
                      type="button"
                      className={`pill-btn ${voiceActive ? 'active' : ''}`}
                      onClick={handleVoiceInput}
                      title="Speech-to-Text Voice Dictation"
                    >
                      <Mic size={18} style={{ color: voiceActive ? '#ef4444' : 'inherit' }} />
                    </button>
                    <button
                      type="submit"
                      className="btn-send-pill"
                      disabled={isAsking || !question.trim() || !activeFile}
                      title="Send message"
                    >
                      <Send size={15} />
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        ) : (

          /* WORK TAB: STUNNING RAG WORKSPACE ANALYTICS & PARAMETERS */
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '2rem 3rem',
            maxWidth: '1000px',
            margin: '0 auto',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '2rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
              <Sliders size={26} style={{ color: '#2563eb' }} />
              <h2 style={{ fontFamily: 'Outfit', fontSize: '1.8rem', fontWeight: 600 }}>Document RAG Parameters</h2>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 150px))',
              gap: '1.5rem'
            }}>

              {/* Configuration panel CARD */}
              <div style={{
                background: 'var(--sidebar-bg)',
                border: '1px solid var(--panel-border)',
                borderRadius: '16px',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.2rem'
              }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, borderBottom: '1px solid var(--panel-border)', paddingBottom: '0.5rem' }}>
                  Chunking Parameters
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyBetween: 'space-between', fontSize: '0.85rem' }}>
                    <span>Target Chunk Size:</span>
                    <strong style={{ marginLeft: 'auto' }}>{chunkSize} tokens</strong>
                  </div>
                  <input
                    type="range"
                    min="200"
                    max="2000"
                    step="100"
                    value={chunkSize}
                    onChange={e => setChunkSize(parseInt(e.target.value))}
                    style={{ width: '100%', accentColor: '#2563eb' }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyBetween: 'space-between', fontSize: '0.85rem' }}>
                    <span>Chunk Overlap:</span>
                    <strong style={{ marginLeft: 'auto' }}>{chunkOverlap} tokens</strong>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="500"
                    step="20"
                    value={chunkOverlap}
                    onChange={e => setChunkOverlap(parseInt(e.target.value))}
                    style={{ width: '100%', accentColor: '#2563eb' }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyBetween: 'space-between', fontSize: '0.85rem' }}>
                    <span>Retrieval Top-K (Passages):</span>
                    <strong style={{ marginLeft: 'auto' }}>k = {ragK}</strong>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={ragK}
                    onChange={e => setRagK(parseInt(e.target.value))}
                    style={{ width: '100%', accentColor: '#2563eb' }}
                  />
                </div>
              </div>

              {/* System Instruction panel CARD */}
              <div style={{
                background: 'var(--sidebar-bg)',
                border: '1px solid var(--panel-border)',
                borderRadius: '16px',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem'
              }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, borderBottom: '1px solid var(--panel-border)', paddingBottom: '0.5rem' }}>
                  System Instructions
                </h3>

                <textarea
                  value={systemPrompt}
                  onChange={e => setSystemPrompt(e.target.value)}
                  style={{
                    width: '100%',
                    height: '120px',
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid var(--panel-border)',
                    borderRadius: '8px',
                    padding: '0.8rem',
                    color: 'white',
                    fontFamily: 'inherit',
                    fontSize: '0.85rem',
                    resize: 'none',
                    outline: 'none'
                  }}
                />

                <button style={{
                  background: '#2563eb',
                  color: 'white',
                  padding: '0.6rem',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}>
                  <Play size={14} />
                  <span>Re-index Active Documents</span>
                </button>
              </div>
            </div>

            {/* Document Analytics data representation CARD */}
            <div style={{
              background: 'var(--sidebar-bg)',
              border: '1px solid var(--panel-border)',
              borderRadius: '16px',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, borderBottom: '1px solid var(--panel-border)', paddingBottom: '0.5rem' }}>
                Vector Store Document Details
              </h3>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--panel-border)' }}>
                      <th style={{ padding: '0.8rem 0' }}>Document Name</th>
                      <th style={{ padding: '0.8rem 0' }}>Vector Size</th>
                      <th style={{ padding: '0.8rem 0' }}>Analyzed Date</th>
                      <th style={{ padding: '0.8rem 0' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uploadedFiles.map((fileInfo, keyId) => (
                      <tr key={keyId} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                        <td style={{ padding: '0.8rem 0', fontWeight: 500 }}>{fileInfo.name}</td>
                        <td style={{ padding: '0.8rem 0' }}>{fileInfo.chunks} vectors ({fileInfo.size})</td>
                        <td style={{ padding: '0.8rem 0', color: 'var(--text-secondary)' }}>{fileInfo.date}</td>
                        <td style={{ padding: '0.8rem 0', color: '#10b981' }}>Active Vectorized</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
