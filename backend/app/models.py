from typing import Literal, Optional
from pydantic import BaseModel, Field

ComponentType = Literal["Whole Blood", "RBC", "Plasma", "Platelets"]
ScreeningStatus = Literal["passed", "deferred", "failed"]
InventoryStatus = Literal["available", "reserved", "issued", "expired", "discarded"]
UrgencyLevel = Literal["routine", "urgent", "critical"]
RequestStatus = Literal["pending", "partial", "fulfilled", "cancelled"]


class DonorCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    blood_group_id: int = Field(..., ge=1, le=8)
    date_of_birth: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    phone: str = Field(..., min_length=7, max_length=20)
    email: Optional[str] = Field(default=None, max_length=150)
    city: str = Field(..., min_length=2, max_length=80)
    is_eligible: bool = True


class DonorUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, min_length=7, max_length=20)
    email: Optional[str] = Field(default=None, max_length=150)
    city: Optional[str] = Field(default=None, min_length=2, max_length=80)
    is_eligible: Optional[bool] = None


class DonationCreate(BaseModel):
    donor_id: int = Field(..., gt=0)
    donation_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    volume_ml: int = Field(..., gt=0, le=600)
    hemoglobin_level: float = Field(..., ge=5.0, le=22.0)
    component_type: ComponentType = "Whole Blood"
    screening_status: ScreeningStatus = "passed"
    notes: Optional[str] = Field(default=None, max_length=500)


class InventoryStatusUpdate(BaseModel):
    status: Literal["available", "reserved", "discarded"]


class HospitalCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    license_no: str = Field(..., min_length=3, max_length=60)
    phone: str = Field(..., min_length=7, max_length=20)
    city: str = Field(..., min_length=2, max_length=80)
    address: str = Field(..., min_length=3, max_length=250)


class HospitalRequestCreate(BaseModel):
    hospital_id: int = Field(..., gt=0)
    blood_group_id: int = Field(..., ge=1, le=8)
    component_type: ComponentType = "Whole Blood"
    units_requested: int = Field(..., gt=0, le=50)
    urgency: UrgencyLevel = "routine"
    notes: Optional[str] = Field(default=None, max_length=500)


class FulfillRequestPayload(BaseModel):
    issued_by: str = Field(default="Blood Bank Coordinator", min_length=2, max_length=120)
    allow_partial: bool = True
    notes: Optional[str] = Field(default=None, max_length=500)
