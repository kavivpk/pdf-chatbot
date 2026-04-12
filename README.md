# AI-Powered PDF Chatbot

A full-stack AI-powered PDF chatbot built with React (Vite frontend) and FastAPI (Python backend), featuring semantic search via FAISS and Google Gemini.

## 🚀 Features

- **Upload & Process PDFs**: Extracts text from PDFs using `PyPDFLoader` and splits it into manageable tokens.
- **Semantic Vector Search**: Uses HuggingFace's `all-MiniLM-L6-v2` embeddings stored locally via FAISS.
- **Intelligent Q&A**: Uses Google Gemini to generate accurate answers based strictly on retrieved chunks (RAG).
- **Beautiful Glassmorphic UI**: Fully responsive frontend built with React and custom vanilla CSS for a premium aesthetic.
- **Real-time Interaction**: Chat UI with loading states and animated typing indicators.

## 📁 Repository Structure

```
pdf_chatbot/
├── backend/
│   ├── .env.example        # Template for environment variables
│   ├── main.py             # FastAPI entrypoint, routing & endpoints
│   ├── rag.py              # LangChain RAG pipeline (vector DB, embeddings, LLM)
│   └── requirements.txt    # Python dependencies
└── frontend/
    ├── package.json        
    ├── vite.config.js
    └── src/
        ├── App.jsx         # Main React component (Upload + Chat logic)
        ├── App.css         # Component-specific styles and animations
        ├── index.css       # Global aesthetics and light/dark tokens
        └── main.jsx        # App entry point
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
# Edit .env file and set GEMINI_API_KEY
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
