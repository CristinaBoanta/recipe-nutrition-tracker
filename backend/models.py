from sqlalchemy import Column, Integer, String
from database import Base
from pydantic import BaseModel

class Item(Base):
    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    quantity = Column(String)
    calories = Column(String)
    protein = Column(String)

class ItemCreate(BaseModel):
    name: str
    quantity: str
    calories: str
    protein: str