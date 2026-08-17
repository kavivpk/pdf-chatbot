# StudyBot AI — Enterprise Document RAG Platform

An enterprise-grade Retrieval-Augmented Generation (RAG) platform built with **React 19 (Vite)** and **FastAPI (Python)**, featuring fast semantic search via **FAISS** and **Groq Llama 3.1 8B**.

---

## 📚 Technical Documentation & Interview Guides

For in-depth architectural details and technical interview preparation:
- 📑 **[System Architecture & Design Document](file:///d:/Desktop/Git/pdf_chatbot/docs/ARCHITECTURE_AND_SYSTEM_DESIGN.md)**: Deep dive into the RAG pipeline, sequence flows, component architecture, and tech stack choices.
- 🎯 **[Interview Mastery & Technical Q&A Guide](file:///d:/Desktop/Git/pdf_chatbot/docs/INTERVIEW_MASTERY_GUIDE.md)**: Elevator pitches (30s, 2m, 5m) and top 25 technical interview questions for product-based company interviews (FAANG / Tier-1).

---

## 🚀 Key Features

- **Multi-Format Ingestion**: Supports unstructured documents (**PDF**) and structured tabular data (**CSV**, **Excel**).
- **Sub-Millisecond Vector Search**: In-memory **FAISS** index for fast nearest-neighbor similarity retrieval.
- **Groq LPU Acceleration**: High-throughput LLM inference powered by **Llama 3.1 8B** on Groq LPUs (>300 tokens/sec).
- **Obsidian Dark ChatGPT Go UI**: Modern React 19 interface with glassmorphism, responsive drawer settings, and custom CSS design tokens.
- **Sequential Thinking Ticker**: Real-time visualization of intermediate reasoning steps.
- **Markdown & Code Formatting**: `react-markdown` integration for structured AI answers.
- **Speech-to-Text Voice Dictation**: Web Speech API integration for direct voice querying.

---

## 📁 Repository Structure

```
pdf_chatbot/
├── docs/
│   ├── ARCHITECTURE_AND_SYSTEM_DESIGN.md # Detailed system design & component diagrams
│   └── INTERVIEW_MASTERY_GUIDE.md        # Technical interview Q&A for product companies
├── backend/
│   ├── Procfile             # Cloud deployment entry point
│   ├── main.py              # FastAPI endpoints (/upload, /ask)
│   ├── rag.py               # RAG pipeline (document parsing, FAISS, Groq Llama 3.1)
│   └── requirements.txt     # Optimized Python dependencies
└── frontend/
    ├── package.json        
    ├── vite.config.js
    └── src/
        ├── App.jsx          # React 19 UI component (Chat, Sidebar, Settings)
        ├── App.css          # Glassmorphism layout & animations
        └── index.css        # Design tokens & obsidian dark theme
```

## ⚙️ Setup Instructions

### 1. Backend Setup

Prerequisites: Python 3.9+

Open a terminal and navigate to the backend directory:
```bash
cd backend
```

1. Create a virtual environment (optional but recommended):
```bash
python -m venv venv
venv\Scripts\activate   # On Windows
# source venv/bin/activate # On Mac/Linux
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Configure API Key:
Copy `.env.example` to `.env` and insert your Gemini API Key:
```bash
cp .env.example .env
# Edit .env file and set GROQ_API_KEY
```

4. Run the API Server:
```bash
uvicorn main:app --reload
```
The FastAPI server will be running at `http://127.0.0.1:8000`. 
(API docs available at `http://127.0.0.1:8000/docs`)

### 2. Frontend Setup

Prerequisites: Node.js (v16+)

Open a new terminal and navigate to the frontend directory:
```bash
cd frontend
```

1. Install dependencies:
```bash
npm install
```

2. Run the Development Server:
```bash
npm run dev
```
The React app will be running at `http://localhost:5173` (or whatever port Vite selects).

## 💡 Example Usage

1. Open your browser and go to `http://localhost:5173`.
2. Click on the **Upload box** to select a `.pdf` file.
3. Click **Upload & Process**. The system will chunk the document and index the embeddings.
4. Once processed, type a question in the chat input at the bottom.
5. Click **Send** to query the LLM. The system will retrieve relevant context from your PDF and stream/display an answer!
