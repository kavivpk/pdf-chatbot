import warnings
warnings.filterwarnings("ignore", category=UserWarning)
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from rag import rag_system

app = FastAPI(title="PDF Chatbot API")

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust in production
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QuestionRequest(BaseModel):
    question: str

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    filename = file.filename.lower()
    if not (filename.endswith(".pdf") or filename.endswith(".csv") or filename.endswith(".xlsx")):
        raise HTTPException(status_code=400, detail="Only PDF, CSV, and Excel (.xlsx) files are supported.")
        
    try:
        contents = await file.read()
        if filename.endswith(".pdf"):
            result_message = rag_system.process_pdf(contents)
        else:
            result_message = rag_system.process_excel(contents, file.filename)
            
        return {"status": "success", "message": result_message}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ask")
async def ask_question(req: QuestionRequest):
    if not req.question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
        
    try:
        answer = rag_system.ask_question(req.question)
        return {"status": "success", "answer": answer}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
