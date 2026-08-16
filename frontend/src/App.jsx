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
  Clock, 
  Plug, 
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
  Pin,
  Sliders,
  Play
} from 'lucide-react';
import './App.css';

function App() {
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(true); // Default true since we mock-initialize kaviyarasu_web.pdf
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([
    { type: 'system', text: '✅ "kaviyarasu_web.pdf" loaded from library. Ask anything about it!' }
  ]);
  const [isAsking, setIsAsking] = useState(false);
  const [theme, setTheme] = useState('dark');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' or 'work'
  const [searchQuery, setSearchQuery] = useState('');
  const [thinkMode, setThinkMode] = useState(true); // Default thinking mode ON to impress the user
  const [voiceActive, setVoiceActive] = useState(false);
  
  // Custom states for thinking step visualization
  const [thinkingSteps, setThinkingSteps] = useState([
    { id: 1, label: 'Searching document vector store for relevant chunks...', status: 'pending' },
    { id: 2, label: 'Analyzing semantic similarities with Groq Embeddings...', status: 'pending' },
    { id: 3, label: 'Synthesizing response based on retrieved facts...', status: 'pending' }
  ]);
  const [showThinkingProcess, setShowThinkingProcess] = useState(true);

  // Library/Recent Files State initialized with kaviyarasu_web.pdf from screenshot
  const [uploadedFiles, setUploadedFiles] = useState([
    { name: 'kaviyarasu_web.pdf', date: 'Just now', chunks: 24, size: '1.2 MB' },
    { name: 'financial_report_2026.xlsx', date: '2 hours ago', chunks: 45, size: '840 KB' },
    { name: 'student_database.csv', date: '1 day ago', chunks: 12, size: '240 KB' }
  ]);
  const [activeFile, setActiveFile] = useState(uploadedFiles[0]);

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
    setChatHistory([{ type: 'system', text: activeFile ? `🧹 Chat reset. Context remains bound to "${activeFile.name}".` : '🧹 Chat reset. Please select/upload a file.' }]);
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
      
      const response = await fetch('http://127.0.0.1:8000/upload', {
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

    // Initialize thinking step states
    setThinkingSteps([
      { id: 1, label: 'Searching document vector store for relevant chunks...', status: 'processing' },
      { id: 2, label: 'Analyzing semantic similarities with Groq Embeddings...', status: 'pending' },
      { id: 3, label: 'Synthesizing response based on retrieved facts...', status: 'pending' }
    ]);

    try {
      // Simulate sequential visual steps if thinkMode is active (for premium UX feeling)
      if (thinkMode) {
        await new Promise(r => setTimeout(r, 600));
        setThinkingSteps(prev => prev.map(s => s.id === 1 ? { ...s, status: 'done' } : s.id === 2 ? { ...s, status: 'processing' } : s));
        await new Promise(r => setTimeout(r, 600));
        setThinkingSteps(prev => prev.map(s => s.id === 2 ? { ...s, status: 'done' } : s.id === 3 ? { ...s, status: 'processing' } : s));
        await new Promise(r => setTimeout(r, 400));
      }

      const response = await fetch('http://127.0.0.1:8000/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: currentQuestion }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Failed to retrieve response');
      }

      const data = await response.json();
      
      setThinkingSteps(prev => prev.map(s => ({ ...s, status: 'done' })));
      
      setChatHistory(prev => [
        ...prev, 
        { 
          type: 'ai', 
          text: data.answer,
          thoughtSteps: thinkMode ? true : false
        }
      ]);
    } catch (error) {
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
          <div className="sidebar-section">
            <div className="sidebar-item" onClick={() => setActiveTab('chat')}>
              <Compass size={18} />
              <span>Library</span>
            </div>
            <div className="sidebar-item">
              <Clock size={18} />
              <span>Scheduled</span>
              <span className="sidebar-item-meta" style={{marginLeft: 'auto'}}>3</span>
            </div>
            <div className="sidebar-item">
              <Plug size={18} />
              <span>Plugins</span>
            </div>
            <div className="sidebar-item">
              <MoreHorizontal size={18} />
              <span>More</span>
            </div>
          </div>

          {/* ACTIVE DOCUMENTS (PINNED SECTION) */}
          <div className="sidebar-section">
            <div className="sidebar-section-title">
              <span>Active Documents</span>
              <Pin size={12} />
            </div>
            
            {/* Search Files Box */}
            <div style={{
              display: 'flex', 
              alignItems: 'center', 
              background: 'rgba(0,0,0,0.15)',
              border: '1px solid var(--panel-border)',
              borderRadius: '6px',
              padding: '0.2rem 0.5rem',
              margin: '0.2rem 0.8rem 0.5rem 0.8rem'
            }}>
              <Search size={14} style={{color: 'var(--text-secondary)'}} />
              <input 
                type="text" 
                placeholder="Search documents..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.75rem',
                  color: 'white',
                  paddingLeft: '0.4rem',
                  width: '100%'
                }}
              />
            </div>

            {filteredFiles.length === 0 ? (
              <div style={{fontSize: '0.75rem', color: 'var(--text-secondary)', padding: '0.5rem 1rem', fontStyle: 'italic'}}>
                No documents found
              </div>
            ) : (
              filteredFiles.map((fileItem, idx) => (
                <div 
                  key={idx} 
                  className={`sidebar-item ${activeFile && activeFile.name === fileItem.name ? 'active' : ''}`}
                  onClick={() => handleSelectFile(fileItem)}
                >
                  <FileText size={16} style={{color: '#60a5fa'}} />
                  <span className="sidebar-item-text" title={fileItem.name}>{fileItem.name}</span>
                  <button 
                    style={{color: 'var(--text-secondary)', padding: '0.1rem'}}
                    onClick={(e) => handleDeleteFile(e, fileItem.name)}
                    title="Remove context"
                  >
                    <Trash2 size={13} className="hover:text-red-500" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* MOCK PROJECTS LIST SECTION */}
          <div className="sidebar-section">
            <div className="sidebar-section-title">
              <span>Projects</span>
              <ChevronDown size={12} />
            </div>
            <div className="sidebar-item">
              <Folder size={16} style={{color: '#a78bfa'}} />
              <span>GFG Prep</span>
            </div>
            <div className="sidebar-item">
              <Folder size={16} style={{color: '#f43f5e'}} />
              <span>English Vocabulary</span>
            </div>
            <div className="sidebar-item">
              <Folder size={16} style={{color: '#10b981'}} />
              <span>SQL Queries</span>
            </div>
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
              <button onClick={toggleTheme} style={{padding: '0.2rem'}} title="Toggle Theme">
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
        <header className="main-header" style={{paddingLeft: isSidebarCollapsed ? '4rem' : '1.5rem'}}>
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
            <button className="btn-sidebar-icon" title="Workspace Settings">
              <Settings size={18} />
            </button>
          </div>
        </header>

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
                      
                      {/* Dynamic Thinking Process indicator inside AI response bubble */}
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
                              <div className="thinking-step done">
                                <CheckCircle size={12} />
                                <span>Searched document vector database</span>
                              </div>
                              <div className="thinking-step done">
                                <CheckCircle size={12} />
                                <span>Analyzed chunk semantic relevancy</span>
                              </div>
                              <div className="thinking-step done">
                                <CheckCircle size={12} />
                                <span>Synthesized answer with Llama 3.1</span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="message-bubble">
                        {msg.text}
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
                            <Brain size={14} className="animate-pulse" />
                            <span>Thinking...</span>
                          </div>
                          <div className="thinking-steps">
                            {thinkingSteps.map((step) => (
                              <div key={step.id} className={`thinking-step ${step.status}`}>
                                {step.status === 'done' ? (
                                  <CheckCircle size={12} className="text-emerald-500" />
                                ) : step.status === 'processing' ? (
                                  <Loader2 size={12} className="animate-spin text-blue-500" />
                                ) : (
                                  <span style={{width: 12, height: 12, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'inline-block'}} />
                                )}
                                <span>{step.label}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Only show typing dots when not showing active thinking logs */}
                      {(!thinkMode || thinkingSteps[2].status === 'done') && (
                        <div className="message-bubble typing-indicator-chat">
                          <span></span><span></span><span></span>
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
                    placeholder={activeFile ? `Ask anything about ${activeFile.name}...` : "Attach a document using '+' to begin..."}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    disabled={isAsking || !activeFile}
                    className="pill-input"
                  />

                  {/* Controller Action switches */}
                  <div className="pill-controls">
                    <button 
                      type="button" 
                      className={`pill-btn ${thinkMode ? 'active' : ''}`}
                      onClick={() => setThinkMode(!thinkMode)}
                      title="Toggle RAG Chain Thinking Process Logs"
                    >
                      <Brain size={18} />
                    </button>
                    <button 
                      type="button" 
                      className={`pill-btn ${voiceActive ? 'active' : ''}`}
                      onClick={handleVoiceInput}
                      title="Speech-to-Text Voice Dictation"
                    >
                      <Mic size={18} style={{color: voiceActive ? '#ef4444' : 'inherit'}} />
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
            <div style={{display: 'flex', alignItems: 'center', gap: '0.8rem'}}>
              <Sliders size={26} style={{color: '#2563eb'}} />
              <h2 style={{fontFamily: 'Outfit', fontSize: '1.8rem', fontWeight: 600}}>Document RAG Parameters</h2>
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
                <h3 style={{fontSize: '1rem', fontWeight: 600, borderBottom: '1px solid var(--panel-border)', paddingBottom: '0.5rem'}}>
                  Chunking Parameters
                </h3>
                
                <div style={{display: 'flex', flexDirection: 'column', gap: '0.5rem'}}>
                  <div style={{display: 'flex', justifyBetween: 'space-between', fontSize: '0.85rem'}}>
                    <span>Target Chunk Size:</span>
                    <strong style={{marginLeft: 'auto'}}>{chunkSize} tokens</strong>
                  </div>
                  <input 
                    type="range" 
                    min="200" 
                    max="2000" 
                    step="100"
                    value={chunkSize}
                    onChange={e => setChunkSize(parseInt(e.target.value))}
                    style={{width: '100%', accentColor: '#2563eb'}}
                  />
                </div>

                <div style={{display: 'flex', flexDirection: 'column', gap: '0.5rem'}}>
                  <div style={{display: 'flex', justifyBetween: 'space-between', fontSize: '0.85rem'}}>
                    <span>Chunk Overlap:</span>
                    <strong style={{marginLeft: 'auto'}}>{chunkOverlap} tokens</strong>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="500" 
                    step="20"
                    value={chunkOverlap}
                    onChange={e => setChunkOverlap(parseInt(e.target.value))}
                    style={{width: '100%', accentColor: '#2563eb'}}
                  />
                </div>

                <div style={{display: 'flex', flexDirection: 'column', gap: '0.5rem'}}>
                  <div style={{display: 'flex', justifyBetween: 'space-between', fontSize: '0.85rem'}}>
                    <span>Retrieval Top-K (Passages):</span>
                    <strong style={{marginLeft: 'auto'}}>k = {ragK}</strong>
                  </div>
                  <input 
                    type="range" 
                    min="1" 
                    max="10" 
                    step="1"
                    value={ragK}
                    onChange={e => setRagK(parseInt(e.target.value))}
                    style={{width: '100%', accentColor: '#2563eb'}}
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
                <h3 style={{fontSize: '1rem', fontWeight: 600, borderBottom: '1px solid var(--panel-border)', paddingBottom: '0.5rem'}}>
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
              <h3 style={{fontSize: '1rem', fontWeight: 600, borderBottom: '1px solid var(--panel-border)', paddingBottom: '0.5rem'}}>
                Vector Store Document Details
              </h3>
              
              <div style={{overflowX: 'auto'}}>
                <table style={{width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left'}}>
                  <thead>
                    <tr style={{borderBottom: '1px solid var(--panel-border)'}}>
                      <th style={{padding: '0.8rem 0'}}>Document Name</th>
                      <th style={{padding: '0.8rem 0'}}>Vector Size</th>
                      <th style={{padding: '0.8rem 0'}}>Analyzed Date</th>
                      <th style={{padding: '0.8rem 0'}}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uploadedFiles.map((fileInfo, keyId) => (
                      <tr key={keyId} style={{borderBottom: '1px solid rgba(255,255,255,0.02)'}}>
                        <td style={{padding: '0.8rem 0', fontWeight: 500}}>{fileInfo.name}</td>
                        <td style={{padding: '0.8rem 0'}}>{fileInfo.chunks} vectors ({fileInfo.size})</td>
                        <td style={{padding: '0.8rem 0', color: 'var(--text-secondary)'}}>{fileInfo.date}</td>
                        <td style={{padding: '0.8rem 0', color: '#10b981'}}>Active Vectorized</td>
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
