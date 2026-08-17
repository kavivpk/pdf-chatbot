# StudyBot AI / DocuMind — System Architecture & Technical Design

## 1. Executive Summary

**StudyBot AI** is a production-grade, enterprise-ready **Retrieval-Augmented Generation (RAG)** platform designed to ingest unstructured (PDF) and structured (CSV, Excel) document formats, parse and chunk textual nodes, build high-dimensional vector index structures, and synthesize contextually grounded answers using the **Llama 3.1 8B** Large Language Model powered by Groq's LPU inference engine.

The platform combines a ultra-responsive **ChatGPT Go-inspired Obsidian Dark Frontend** (React 19, Vite, CSS Design Tokens) with a high-throughput **FastAPI Microservice Backend** (Async Python, LangChain Core, FAISS Indexing).

---

## 2. High-Level Architecture Diagram

```mermaid
graph TD
    subgraph Client Layer [Frontend - React 19 + Vite]
        UI[ChatGPT Go Obsidian UI]
        State[React State / SpeechRecognition]
        Uploader[Auto File Ingest Component]
        InputPill[Dynamic Pill & Ticker]
    end

    subgraph API Layer [Backend Gateway - FastAPI]
        Router[FastAPI ASGI Router]
        CORS[CORS Middleware]
        Validation[Pydantic Schema Validator]
    end

    subgraph RAG Orchestration [LangChain Engine]
        PDFProc[PyPDF Document Loader]
        ExcelProc[Pandas Data Normalizer]
        Chunker[Recursive Character Text Splitter]
        EmbedEngine[Groq / Hash Embedding Engine]
        VectorDB[(FAISS Vector Store Index)]
    end

    subgraph LLM & Inference Layer [Groq Cloud LPU]
        LLM[ChatGroq - Llama 3.1 8B Instant]
        Chain[RetrievalQA Stuff Chain]
    end

    UI -->|1. Drag & Drop File| Uploader
    Uploader -->|2. POST /upload FormData| Router
    Router --> CORS --> Validation
    Validation -->|3. Raw Bytes| PDFProc
    Validation -->|3. CSV/XLSX Bytes| ExcelProc
    PDFProc --> Chunker
    ExcelProc --> Chunker
    Chunker -->|4. Text Chunks| EmbedEngine
    EmbedEngine -->|5. 384-Dim Dense Vectors| VectorDB

    UI -->|6. POST /ask JSON Question| Router
    Router --> Chain
    Chain -->|7. Embed Query| EmbedEngine
    EmbedEngine -->|8. Query Vector| VectorDB
    VectorDB -->|9. Top-K Relevant Context Chunks| Chain
    Chain -->|10. Context + Prompt| LLM
    LLM -->|11. Synthesized Response| Chain
    Chain -->|12. JSON Response| UI
```

---

## 3. Core Component Breakdown

### A. Frontend Architecture (React 19 + Vite)
- **State Management**: Zero heavy third-party state managers (Redux/Zustand) needed; state is strictly scoped using native React Hooks (`useState`, `useRef`, `useEffect`) for maximum performance and sub-10ms render cycles.
- **UI & Aesthetic Tokens**: Customized obsidian dark theme (`#0d0d0d`, `#171717`, `#212121`) with glassmorphism overlays, custom CSS keyframe animations (`slideInRight`, sequential ticker fade), and Lucide SVG icons.
- **Markdown Renderer**: Integrated `react-markdown` to parse structured Markdown responses (bolding, lists, code blocks, blockquotes) into semantic HTML elements.
- **Voice Dictation**: Web Speech API (`webkitSpeechRecognition`) for native browser-based voice-to-text dictation directly into the prompt pill.

### B. API Gateway & Middleware (FastAPI)
- **Async Execution**: Leveraging Python `async/await` and Starlette ASGI runtime for non-blocking asynchronous payload processing.
- **Validation**: Pydantic models (`QuestionRequest`) enforce strict typing on incoming request bodies.
- **CORS Handling**: `CORSMiddleware` configured with wildcard/specified origins for seamless local and production cloud deployment.

### C. RAG Pipeline & Vector Indexing (LangChain + FAISS)
- **Document Parsing**:
  - `PyPDFLoader`: Ingests binary PDF byte buffers via `tempfile` isolation, extracting page-by-page text.
  - `Pandas Data Loader`: Iterates over CSV/Excel rows, serializing each tabular record into a key-value document format (`Col1: Val1, Col2: Val2`).
- **Text Chunking**:
  - `RecursiveCharacterTextSplitter`: Splits text into `1000`-character chunks with a `100`-character overlap. Overlapping preserves semantic context across chunk boundaries (`\n\n`, `\n`, `" "`, `""`).
- **Vector Embedding**:
  - `GroqEmbeddings`: Converts raw textual chunks into 384-dimensional dense floating-point vector representations.
- **Vector Search & Indexing**:
  - `FAISS` (Facebook AI Similarity Search): In-memory L2/Cosine Euclidean distance index structure. Performs $O(\log N)$ nearest-neighbor similarity searches to return top-4 ($K=4$) relevant chunks for any query.

### D. Inference Engine (Groq LPU + Llama 3.1 8B)
- **ChatGroq**: Connected via `GROQ_API_KEY`, delivering ultra-fast inference speed (>300 tokens/sec) on Groq's Tensor Streaming LPUs.
- **RetrievalQA Chain**: Combines top-K retrieved context documents into a prompt context template, instructing Llama 3.1 to answer strictly based on retrieved evidence to minimize LLM hallucination.

---

## 4. End-to-End Data Flow

1. **Document Upload Stage**:
   - User attaches PDF/Excel via `+` button in input pill.
   - Frontend triggers `autoUpload(file)`. Toast notification appears.
   - Backend receives `POST /upload` with multipart form data.
   - File is parsed, chunked, embedded, and added to the active FAISS vector index.
   - Response returns `{ status: "success", message: "Processed X chunks" }`.

2. **Query & Answer Stage**:
   - User types a query or uses Voice Dictation and hits Send.
   - Frontend starts sequential thinking ticker animation ("Searching vector database...", "Analyzing semantic relevance...", "Synthesizing answer...").
   - Backend receives `POST /ask` with `{ "question": "..." }`.
   - Vector store embeds query and retrieves Top-4 matching document chunks.
   - `RetrievalQA` chain constructs augmented prompt and sends it to Groq Llama 3.1.
   - Groq streams/returns synthesized answer.
   - Frontend renders formatted markdown answer inside a borderless AI chat bubble.

---

## 5. Technology Stack Summary

| Layer | Technology | Key Reason Selected |
| :--- | :--- | :--- |
| **Frontend Framework** | React 19 + Vite | Fast HMR, lightweight bundle (332 KB), concurrent rendering |
| **Styling** | Vanilla CSS Tokens | Zero runtime CSS-in-JS overhead, complete design control |
| **Markdown Engine** | `react-markdown` | Seamless rendering of AI markdown syntax (lists, code, bold) |
| **Backend Framework** | FastAPI (Python 3.11+) | Asynchronous ASGI performance, automatic OpenAPI OpenAPI docs |
| **Orchestration** | LangChain Core / Classic | Standardized abstractions for Document Loaders, Splitters, and QA Chains |
| **Vector Store** | FAISS (`faiss-cpu`) | Sub-millisecond vector similarity search, low RAM footprint |
| **LLM Provider** | Groq (`llama-3.1-8b`) | Industry-leading inference throughput (>300 tokens/sec) |
| **Data Parsing** | PyPDF, Pandas, OpenPyXL | Supports both unstructured documents and structured spreadsheets |
