import { useState, useRef, useEffect } from 'react';
import './App.css';

function App() {
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isAsking, setIsAsking] = useState(false);
  const [theme, setTheme] = useState('dark');
  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.remove('light-mode');
    }
  }, [theme]);

  // Auto-scroll to bottom when chat updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isAsking]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setUploadSuccess(false);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://127.0.0.1:8000/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Upload failed');
      }

      setUploadSuccess(true);
      setChatHistory([{ type: 'system', text: `✅ "${file.name}" uploaded and processed! You can now ask questions.` }]);
    } catch (error) {
      alert("Error uploading file: " + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!question.trim() || isAsking) return;

    const currentQuestion = question;
    setQuestion('');
    setChatHistory(prev => [...prev, { type: 'user', text: currentQuestion }]);
    setIsAsking(true);

    try {
      const response = await fetch('http://127.0.0.1:8000/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: currentQuestion }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Failed to get answer');
      }

      const data = await response.json();
      setChatHistory(prev => [...prev, { type: 'ai', text: data.answer }]);
    } catch (error) {
      setChatHistory(prev => [...prev, { type: 'system', text: `❌ Error: ${error.message}` }]);
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="app-container">
      <button className="theme-toggle-btn" onClick={toggleTheme}>
        {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
      </button>

      <div className="glass-panel main-panel">
        <header className="header">
          <h1>StudyBot AI</h1>
          <p>Upload your PDF or Excel file and ask anything — powered by semantic search.</p>
        </header>

        <section className="upload-section">
          <div className="upload-box" onClick={() => fileInputRef.current.click()}>
            <input
              type="file"
              accept=".pdf,.xlsx,.csv"
              ref={fileInputRef}
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            {file ? (
              <span className="file-name">📄 {file.name}</span>
            ) : (
              <span className="upload-placeholder">Click to browse or drag PDF / Excel here</span>
            )}
          </div>
          <button
            className="btn-primary"
            onClick={handleUpload}
            disabled={!file || isUploading}
          >
            {isUploading ? (
              <span className="btn-spinner-wrap">
                <span className="btn-spinner"></span> Processing...
              </span>
            ) : 'Upload & Process'}
          </button>

          {uploadSuccess && <div className="success-badge">✅ Ready for questions!</div>}
        </section>

        <section className="chat-section">
          <div className="chat-window">
            {chatHistory.length === 0 ? (
              <div className="empty-state">
                💬 Upload a document and ask your first question!
              </div>
            ) : (
              chatHistory.map((msg, idx) => (
                <div key={idx} className={`chat-message ${msg.type}-message`}>
                  <div className="message-bubble">{msg.text}</div>
                </div>
              ))
            )}
            {isAsking && (
              <div className="chat-message ai-message">
                <div className="message-bubble typing-indicator">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Enter key is handled by form onSubmit */}
          <form className="input-form" onSubmit={handleAskQuestion}>
            <input
              type="text"
              placeholder="Ask anything about the document… (Enter to send)"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={isAsking || (!uploadSuccess && chatHistory.length === 0)}
              className="chat-input"
            />
            <button
              type="submit"
              className="btn-send"
              disabled={isAsking || !question.trim()}
            >
              {isAsking ? '...' : 'Send'}
            </button>
          </form>
        </section>
      </div>

      <div className="bg-shape shape-1"></div>
      <div className="bg-shape shape-2"></div>
      <div className="bg-shape shape-3"></div>
    </div>
  );
}

export default App;
