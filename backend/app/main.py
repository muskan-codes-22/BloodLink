from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import db_transaction, init_db
from app.routers import donors, inventory, requests
from app.services.inventory_service import sync_expired_inventory


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db(seed=True)
    with db_transaction() as conn:
        sync_expired_inventory(conn)
    yield


app = FastAPI(
    title="BloodLink API",
    description="Blood Bank Inventory & Donor Coordination Management System",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/v1/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "BloodLink API"}


app.include_router(inventory.router, prefix="/api/v1")
app.include_router(donors.router, prefix="/api/v1")
app.include_router(requests.router, prefix="/api/v1")
