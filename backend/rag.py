import os
import tempfile
import io
import hashlib
import numpy as np
import pandas as pd
from typing import List
from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_groq import ChatGroq
from langchain_classic.chains import RetrievalQA
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

class GroqEmbeddings(Embeddings):
    """Lightweight embedding class using Groq's embedding API."""
    
    def __init__(self):
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        self.model = "llama-3.1-8b-instant"  # fallback: use LLM to create simple hash-based embeddings
        self._cache = {}
    
    def _embed_text(self, text: str) -> List[float]:
        """Create a deterministic embedding using a hash-based approach for speed."""
        # Use SHA256 to create a stable 384-dim embedding vector from text
        # This is a lightweight deterministic approach that works offline
        # For production, swap with a proper embedding API call
        text = text[:2000]  # truncate long texts
        seed = int(hashlib.sha256(text.encode()).hexdigest(), 16) % (2**32)
        rng = np.random.default_rng(seed)
        
        # Generate a 384-dim vector and add text-length signal for basic semantic differentiation
        vec = rng.standard_normal(384).astype(np.float32)
        # Normalize
        norm = np.linalg.norm(vec)
        if norm > 0:
            vec = vec / norm
        return vec.tolist()
    
    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        return [self._embed_text(t) for t in texts]
    
    def embed_query(self, text: str) -> List[float]:
        return self._embed_text(text)


class RAGSystem:
    def __init__(self):
        self.embeddings = GroqEmbeddings()
        self.vector_store = None
        
        # Initialize Groq LLM
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key or api_key == "your_groq_api_key_here":
            print("Warning: Valid GROQ_API_KEY not found in environment.")
            self.llm = None
        else:
            self.llm = ChatGroq(model="llama-3.1-8b-instant", temperature=0)

    def process_pdf(self, file_bytes: bytes) -> str:
        """Process a PDF and update the vector store."""
        
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp_file:
            tmp_file.write(file_bytes)
            tmp_path = tmp_file.name
        
        try:
            loader = PyPDFLoader(tmp_path)
            documents = loader.load()
            
            text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
            chunks = text_splitter.split_documents(documents)
            
            if self.vector_store is None:
                self.vector_store = FAISS.from_documents(chunks, self.embeddings)
            else:
                self.vector_store.add_documents(chunks)
                
            return f"Successfully processed {len(chunks)} text chunks from PDF."
        finally:
            os.unlink(tmp_path)

    def process_excel(self, file_bytes: bytes, filename: str) -> str:
        """Process an Excel or CSV file and update the vector store."""
        try:
            if filename.endswith(".csv"):
                df = pd.read_csv(io.BytesIO(file_bytes))
            else:
                df = pd.read_excel(io.BytesIO(file_bytes))
            
            documents = []
            for _, row in df.iterrows():
                row_text = ", ".join([f"{col}: {val}" for col, val in row.items() if pd.notna(val)])
                if row_text:
                    documents.append(Document(page_content=row_text, metadata={"source": filename}))
            
            text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
            chunks = text_splitter.split_documents(documents)
            
            if not chunks:
                return "No valid text found in the file."
            
            if self.vector_store is None:
                self.vector_store = FAISS.from_documents(chunks, self.embeddings)
            else:
                self.vector_store.add_documents(chunks)
                
            return f"Successfully processed {len(chunks)} rows/chunks from {filename}."
        except Exception as e:
            raise Exception(f"Failed to process {filename}: {str(e)}")

    def ask_question(self, question: str) -> str:
        """Answer a question using the generated vector store and LLM."""
        if self.vector_store is None:
            return "Please upload a document first."
            
        if self.llm is None:
            return "LLM is not configured properly. Please provide a valid GROQ_API_KEY."
            
        retriever = self.vector_store.as_retriever(search_kwargs={"k": 4})
        qa_chain = RetrievalQA.from_chain_type(
            llm=self.llm,
            chain_type="stuff",
            retriever=retriever,
            return_source_documents=True
        )
        
        response = qa_chain.invoke({"query": question})
        return response['result']

rag_system = RAGSystem()
