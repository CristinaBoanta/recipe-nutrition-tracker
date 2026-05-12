from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import get_db, engine
import models

# Create tables automatically
models.Base.metadata.create_all(bind=engine)

app = FastAPI()

# Allow your React app to talk to this server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"message": "API is running"}

@app.get("/items")
def get_items(db: Session = Depends(get_db)):
    return db.query(models.Item).all()

@app.post("/items")
def create_item(name: str, description: str, db: Session = Depends(get_db)):
    item = models.Item(name=name, description=description)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item