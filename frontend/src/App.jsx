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

  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.remove('light-mode');
    }
  }, [theme]);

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
        throw new Error('Upload failed');
      }

      setUploadSuccess(true);
      setChatHistory([{ type: 'system', text: `Document "${file.name}" uploaded and processed successfully!` }]);
    } catch (error) {
      alert("Error uploading file: " + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    const currentQuestion = question;
    setQuestion('');
    setChatHistory(prev => [...prev, { type: 'user', text: currentQuestion }]);
    setIsAsking(true);

    try {
      const response = await fetch('http://127.0.0.1:8000/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question: currentQuestion }),
      });

      if (!response.ok) {
        throw new Error('Failed to get answer');
      }

      const data = await response.json();
      setChatHistory(prev => [...prev, { type: 'ai', text: data.answer }]);
    } catch (error) {
      setChatHistory(prev => [...prev, { type: 'system', text: `Error: ${error.message}` }]);
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="app-container">
      <button className="theme-toggle-btn" onClick={toggleTheme} title="Toggle Theme">
        {theme === 'dark' ? '☀️' : '🌙'}
      </button>

      <div className="glass-panel main-panel">
        <header className="header">
          <h1>AI Document Chatbot</h1>
          <p>Upload your document (PDF/Excel) and instantly gain insights with intelligent semantic search.</p>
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
              <span className="file-name">{file.name}</span>
            ) : (
              <span className="upload-placeholder">Click to browse or drag PDF/Excel here</span>
            )}
          </div>
          <button 
            className={`btn-primary ${isUploading ? 'loading' : ''}`} 
            onClick={handleUpload} 
            disabled={!file || isUploading}
          >
            {isUploading ? 'Processing...' : 'Upload & Process'}
          </button>
          
          {uploadSuccess && <div className="success-badge">Ready for questions!</div>}
        </section>

        <section className="chat-section">
          <div className="chat-window">
            {chatHistory.length === 0 ? (
              <div className="empty-state">
                Ask a question about your document and answers will appear here.
              </div>
            ) : (
              chatHistory.map((msg, idx) => (
                <div key={idx} className={`chat-message ${msg.type}-message`}>
                  <div className="message-bubble">{msg.text}</div>
                </div>
              ))
            )}
            {isAsking && (
              <div className="chat-message ai-message loading-message">
                <div className="message-bubble typing-indicator">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
          </div>

          <form className="input-form" onSubmit={handleAskQuestion}>
            <input 
              type="text" 
              placeholder="Ask anything about the document..." 
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={isAsking || chatHistory.length === 0 && !uploadSuccess}
              className="chat-input"
            />
            <button 
              type="submit" 
              className="btn-send"
              disabled={isAsking || !question.trim()}
            >
              Send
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
