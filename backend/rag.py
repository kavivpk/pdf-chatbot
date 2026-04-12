import os
import tempfile
import io
import pandas as pd
from langchain_core.documents import Document
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_groq import ChatGroq
from langchain_classic.chains import RetrievalQA
from dotenv import load_dotenv

load_dotenv()

class RAGSystem:
    def __init__(self):
        self.embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
        self.vector_store = None
        
        # Initialize Groq LLM, we check if key exists
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key or api_key == "your_groq_api_key_here":
            print("Warning: Valid GROQ_API_KEY not found in environment.")
            self.llm = None
        else:
            self.llm = ChatGroq(model="llama-3.1-8b-instant", temperature=0)

    def process_pdf(self, file_bytes: bytes) -> str:
        """Process a PDF and update the vector store."""
        
        # Write to temporary file for PyPDFLoader
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp_file:
            tmp_file.write(file_bytes)
            tmp_path = tmp_file.name
        
        try:
            # Load and split
            loader = PyPDFLoader(tmp_path)
            documents = loader.load()
            
            text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
            chunks = text_splitter.split_documents(documents)
            
            # Store embeddings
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
            
            # Convert each row into a readable sentence format
            # Example: "Column1: Value1, Column2: Value2"
            documents = []
            for _, row in df.iterrows():
                row_text = ", ".join([f"{col}: {val}" for col, val in row.items() if pd.notna(val)])
                if row_text:
                    documents.append(Document(page_content=row_text, metadata={"source": filename}))
            
            # Split the converted text into chunks for processing
            text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
            chunks = text_splitter.split_documents(documents)
            
            if not chunks:
                return "No valid text found in the file."
            
            # Store embeddings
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
            return "Please upload a PDF first."
            
        if self.llm is None:
            return "LLM is not configured properly. Please provide a valid GROQ_API_KEY."
            
        # Create a RetrievalQA chain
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
