
from pydantic import BaseModel, Field, ConfigDict
from datetime import date
from typing import Optional


# ==========================================
# COMMON RESPONSE CONFIGURATION
# ==========================================

class ORMResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ==========================================
# 1. SUBSTATION SCHEMAS
# ==========================================

class SubstationCreate(BaseModel):
    name: str
    location: str
    voltage_level: Optional[str] = None


class SubstationResponse(ORMResponse):
    id: int
    name: str
    location: str
    voltage_level: Optional[str] = None


# ==========================================
# 2. ASSET SCHEMAS
# ==========================================

class AssetCreate(BaseModel):
    asset_code: str
    name: str
    asset_type: str

    manufacturer: Optional[str] = None
    model: Optional[str] = None
    installation_date: Optional[date] = None

    condition: Optional[str] = "Unknown"
    criticality: Optional[str] = "Medium"

    substation_id: int


class AssetResponse(ORMResponse):
    id: int
    asset_code: str
    name: str
    asset_type: str

    manufacturer: Optional[str] = None
    model: Optional[str] = None
    installation_date: Optional[date] = None

    condition: Optional[str] = None
    criticality: Optional[str] = None
    substation_id: int


class AssetUpdate(BaseModel):
    asset_code: Optional[str] = None
    name: Optional[str] = None
    asset_type: Optional[str] = None

    manufacturer: Optional[str] = None
    model: Optional[str] = None
    installation_date: Optional[date] = None

    condition: Optional[str] = None
    criticality: Optional[str] = None
    substation_id: Optional[int] = None


# ==========================================
# 3. CONDITION ASSESSMENT SCHEMAS
# ==========================================

class AssessmentCreate(BaseModel):
    assessment_date: date
    observed_condition: str

    findings: Optional[str] = None
    assessor: Optional[str] = None
    evidence_reference: Optional[str] = None

    asset_id: int


class AssessmentResponse(ORMResponse):
    id: int
    assessment_date: date
    observed_condition: str

    findings: Optional[str] = None
    assessor: Optional[str] = None
    evidence_reference: Optional[str] = None

    asset_id: int


# ==========================================
# 4. MAINTENANCE HISTORY SCHEMAS
# ==========================================

class MaintenanceRecordCreate(BaseModel):
    maintenance_date: date
    activity_type: str

    description: Optional[str] = None
    failure_reported: bool = False

    asset_id: int


class MaintenanceRecordResponse(ORMResponse):
    id: int
    maintenance_date: date
    activity_type: str

    description: Optional[str] = None
    failure_reported: bool

    asset_id: int


# ==========================================
# 5. MAINTENANCE PLAN SCHEMAS
# ==========================================

class MaintenancePlanCreate(BaseModel):
    recommended_action: str
    priority: str

    planned_date: Optional[date] = None
    status: Optional[str] = "Pending"
    reasoning: Optional[str] = None

    asset_id: int


class MaintenancePlanUpdate(BaseModel):
    recommended_action: Optional[str] = None
    priority: Optional[str] = None
    planned_date: Optional[date] = None
    status: Optional[str] = None
    reasoning: Optional[str] = None


class MaintenancePlanResponse(ORMResponse):
    id: int
    recommended_action: str

    priority: Optional[str] = None
    planned_date: Optional[date] = None
    status: Optional[str] = None
    reasoning: Optional[str] = None

    asset_id: int


# ==========================================
# 6. RISK ASSESSMENT SCHEMAS
# ==========================================

class RiskAssessmentCreate(BaseModel):

    # Failure mode
    failure_mode: str = Field(
        min_length=3,
        max_length=150
    )

    # --------------------------------------
    # LIKELIHOOD
    # --------------------------------------

    likelihood_rating: int = Field(ge=1, le=5)

    likelihood_rationale: str = Field(
        min_length=10
    )

    # --------------------------------------
    # INDIVIDUAL CONSEQUENCE DIMENSIONS
    # --------------------------------------

    safety_consequence: int = Field(ge=1, le=5)

    environmental_consequence: int = Field(ge=1, le=5)

    network_consequence: int = Field(ge=1, le=5)

    financial_consequence: int = Field(ge=1, le=5)

    # --------------------------------------
    # CONSEQUENCE RATIONALES
    # --------------------------------------

    safety_rationale: str = Field(min_length=10)

    environmental_rationale: str = Field(min_length=10)

    network_rationale: str = Field(min_length=10)

    financial_rationale: str = Field(min_length=10)

    # --------------------------------------
    # OVERALL CONSEQUENCE
    # --------------------------------------

    # Optional for compatibility with older API clients.
    # The backend should calculate this from the four dimensions.

    consequence_rating: Optional[int] = Field(
        default=None,
        ge=1,
        le=5
    )

    consequence_rationale: Optional[str] = None

    # --------------------------------------
    # EVIDENCE
    # --------------------------------------

    evidence_summary: str = Field(min_length=10)

    evidence_reference: Optional[str] = None

    # --------------------------------------
    # METHODOLOGY
    # --------------------------------------

    methodology_reference: str = Field(min_length=3)

    likelihood_horizon: str = Field(min_length=2)

    assessed_by: Optional[str] = None

    assessment_date: date

    data_confidence: str = "Medium"

    asset_id: int


class RiskAssessmentResponse(ORMResponse):

    id: int
    asset_id: int

    failure_mode: str

    # Likelihood
    likelihood_rating: int
    likelihood_label: str

    likelihood_rationale: str

    # Individual consequence dimensions
    safety_consequence: Optional[int] = None
    environmental_consequence: Optional[int] = None
    network_consequence: Optional[int] = None
    financial_consequence: Optional[int] = None

    safety_rationale: Optional[str] = None
    environmental_rationale: Optional[str] = None
    network_rationale: Optional[str] = None
    financial_rationale: Optional[str] = None

    # Overall consequence
    consequence_rating: int
    consequence_label: str
    consequence_rationale: str

    # Calculated risk
    risk_index: int
    risk_level: Optional[str] = None

    risk_interpretation: Optional[str] = None

    # Evidence
    evidence_summary: str
    evidence_reference: Optional[str] = None

    # Methodology and assessment
    methodology_reference: str
    likelihood_horizon: str

    assessed_by: Optional[str] = None
    assessment_date: date

    data_confidence: str


# ==========================================
# 7. DIAGNOSTIC MEASUREMENT SCHEMAS
# ==========================================

class DiagnosticMeasurementCreate(BaseModel):

    test_type: str
    test_date: date

    sample_id: Optional[str] = None

    parameter: str
    measured_value: float
    unit: str

    laboratory: Optional[str] = None
    test_standard: Optional[str] = None

    interpretation: Optional[str] = None
    interpreted_by: Optional[str] = None
    interpretation_reference: Optional[str] = None

    data_confidence: str = "Medium"

    asset_id: int


class DiagnosticMeasurementResponse(ORMResponse):

    id: int
    asset_id: int

    test_type: str
    test_date: date

    sample_id: Optional[str] = None

    parameter: str
    measured_value: float
    unit: str

    laboratory: Optional[str] = None
    test_standard: Optional[str] = None

    interpretation: Optional[str] = None
    interpreted_by: Optional[str] = None
    interpretation_reference: Optional[str] = None

    data_confidence: str


# ==========================================
# 8. RISK EVIDENCE SCHEMAS
# ==========================================

class RiskEvidenceCreate(BaseModel):
    risk_assessment_id: int
    diagnostic_measurement_id: int

    relevance_note: Optional[str] = None


class RiskEvidenceResponse(ORMResponse):
    id: int

    risk_assessment_id: int
    diagnostic_measurement_id: int

    relevance_note: Optional[str] = None
