
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.session import Base, engine

# =========================================
# IMPORT ALL DATABASE MODELS
# =========================================

from app.models.enquiry import Enquiry
from app.models.client import Client
from app.models.quotation import Quotation
from app.models.booking import Booking
from app.models.project import Project
from app.models.team_member import TeamMember
from app.models.editing_task import EditingTask
from app.models.gallery import Gallery, GalleryMedia
from app.models.delivery import Delivery
from app.models.payment import Payment


# =========================================
# IMPORT ALL API ROUTERS
# =========================================

from app.routers.enquiries import router as enquiries_router
from app.routers.clients import router as clients_router
from app.routers.quotations import router as quotations_router
from app.routers.bookings import router as bookings_router
from app.routers.projects import router as projects_router
from app.routers.team_members import router as team_members_router
from app.routers.editing_tasks import router as editing_tasks_router
from app.routers.galleries import router as galleries_router
from app.routers.deliveries import router as deliveries_router
from app.routers.payments import router as payments_router


# =========================================
# CREATE FASTAPI APPLICATION
# =========================================

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Story Teller Studio OS API",
)


# =========================================
# CORS CONFIGURATION
# =========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================
# CREATE DATABASE TABLES
# =========================================

Base.metadata.create_all(bind=engine)


# =========================================
# REGISTER ALL API ROUTERS
# =========================================

app.include_router(enquiries_router)
app.include_router(clients_router)
app.include_router(quotations_router)
app.include_router(bookings_router)
app.include_router(projects_router)
app.include_router(team_members_router)
app.include_router(editing_tasks_router)
app.include_router(galleries_router)
app.include_router(deliveries_router)
app.include_router(payments_router)


# =========================================
# ROOT ENDPOINT
# =========================================

@app.get("/")
def root():
    return {
        "message": "Story Teller Studio OS API is running"
    }


# =========================================
# HEALTH CHECK
# =========================================

@app.get("/health")
def health():
    return {
        "status": "healthy"
    }



