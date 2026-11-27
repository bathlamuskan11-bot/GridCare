
from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    Float,
    ForeignKey,
    Text,
    Boolean
)
from sqlalchemy.orm import relationship

from app.database import Base


# ==========================================
# 1. SUBSTATION TABLE
# ==========================================

class Substation(Base):
    __tablename__ = "substations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    location = Column(String(150), nullable=False)
    voltage_level = Column(String(50))

    # One substation can contain many assets
    assets = relationship(
        "Asset",
        back_populates="substation"
    )


# ==========================================
# 2. ASSET TABLE
# ==========================================

class Asset(Base):
    __tablename__ = "assets"

    id = Column(Integer, primary_key=True, index=True)

    asset_code = Column(
        String(50),
        unique=True,
        nullable=False
    )

    name = Column(String(100), nullable=False)
    asset_type = Column(String(50), nullable=False)

    manufacturer = Column(String(100))
    model = Column(String(100))
    installation_date = Column(Date)

    condition = Column(String(30), default="Unknown")
    criticality = Column(String(30), default="Medium")

    substation_id = Column(
        Integer,
        ForeignKey("substations.id"),
        nullable=False
    )

    substation = relationship(
        "Substation",
        back_populates="assets"
    )

    assessments = relationship(
        "ConditionAssessment",
        back_populates="asset",
        cascade="all, delete-orphan"
    )

    maintenance_records = relationship(
        "MaintenanceRecord",
        back_populates="asset",
        cascade="all, delete-orphan"
    )

    maintenance_plans = relationship(
        "MaintenancePlan",
        back_populates="asset",
        cascade="all, delete-orphan"
    )

    risk_assessments = relationship(
        "RiskAssessment",
        back_populates="asset",
        cascade="all, delete-orphan"
    )

    diagnostic_measurements = relationship(
        "DiagnosticMeasurement",
        back_populates="asset",
        cascade="all, delete-orphan"
    )


# ==========================================
# 3. CONDITION ASSESSMENT TABLE
# ==========================================

class ConditionAssessment(Base):
    __tablename__ = "condition_assessments"

    id = Column(Integer, primary_key=True, index=True)

    assessment_date = Column(Date, nullable=False)
    observed_condition = Column(String(30), nullable=False)
    findings = Column(Text)
    assessor = Column(String(100))
    evidence_reference = Column(String(255))

    asset_id = Column(
        Integer,
        ForeignKey("assets.id"),
        nullable=False
    )

    asset = relationship(
        "Asset",
        back_populates="assessments"
    )


# ==========================================
# 4. MAINTENANCE HISTORY TABLE
# ==========================================

class MaintenanceRecord(Base):
    __tablename__ = "maintenance_records"

    id = Column(Integer, primary_key=True, index=True)

    maintenance_date = Column(Date, nullable=False)
    activity_type = Column(String(100), nullable=False)
    description = Column(Text)
    failure_reported = Column(Boolean, default=False)

    asset_id = Column(
        Integer,
        ForeignKey("assets.id"),
        nullable=False
    )

    asset = relationship(
        "Asset",
        back_populates="maintenance_records"
    )


# ==========================================
# 5. MAINTENANCE PLANNING TABLE
# ==========================================

class MaintenancePlan(Base):
    __tablename__ = "maintenance_plans"

    id = Column(Integer, primary_key=True, index=True)

    recommended_action = Column(String(150), nullable=False)
    priority = Column(String(30))
    planned_date = Column(Date)
    status = Column(String(30), default="Pending")
    reasoning = Column(Text)

    asset_id = Column(
        Integer,
        ForeignKey("assets.id"),
        nullable=False
    )

    asset = relationship(
        "Asset",
        back_populates="maintenance_plans"
    )


# ==========================================
# 6. RISK ASSESSMENT TABLE
# ==========================================

class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id = Column(Integer, primary_key=True, index=True)

    # Failure mode being evaluated
    failure_mode = Column(String(150), nullable=False)

    # --------------------------------------
    # LIKELIHOOD ASSESSMENT
    # --------------------------------------

    likelihood_rating = Column(Integer, nullable=False)

    likelihood_rationale = Column(Text, nullable=False)

    # --------------------------------------
    # OVERALL CONSEQUENCE
    # --------------------------------------

    # Retained for backward compatibility
    # with existing records and API responses.

    consequence_rating = Column(Integer, nullable=False)

    consequence_rationale = Column(Text, nullable=False)

    # --------------------------------------
    # INDIVIDUAL CONSEQUENCE DIMENSIONS
    # --------------------------------------

    # Ratings from 1 to 5.
    # Nullable to preserve historical records.

    safety_consequence = Column(Integer, nullable=True)

    environmental_consequence = Column(
        Integer,
        nullable=True
    )

    network_consequence = Column(
        Integer,
        nullable=True
    )

    financial_consequence = Column(
        Integer,
        nullable=True
    )

    # --------------------------------------
    # CONSEQUENCE JUSTIFICATIONS
    # --------------------------------------

    safety_rationale = Column(Text, nullable=True)

    environmental_rationale = Column(
        Text,
        nullable=True
    )

    network_rationale = Column(
        Text,
        nullable=True
    )

    financial_rationale = Column(
        Text,
        nullable=True
    )

    # --------------------------------------
    # SUPPORTING TECHNICAL EVIDENCE
    # --------------------------------------

    evidence_summary = Column(Text, nullable=False)

    evidence_reference = Column(String(255))

    # --------------------------------------
    # METHODOLOGY AND ASSESSMENT INFORMATION
    # --------------------------------------

    methodology_reference = Column(
        String(255),
        nullable=False
    )

    likelihood_horizon = Column(
        String(100),
        nullable=False
    )

    assessed_by = Column(String(100))

    assessment_date = Column(Date, nullable=False)

    data_confidence = Column(
        String(30),
        default="Medium"
    )

    # --------------------------------------
    # ASSET RELATIONSHIP
    # --------------------------------------

    asset_id = Column(
        Integer,
        ForeignKey("assets.id"),
        nullable=False
    )

    asset = relationship(
        "Asset",
        back_populates="risk_assessments"
    )

    # --------------------------------------
    # DIAGNOSTIC EVIDENCE RELATIONSHIP
    # --------------------------------------

    evidence_links = relationship(
        "RiskEvidence",
        back_populates="risk_assessment",
        cascade="all, delete-orphan"
    )


# ==========================================
# 7. DIAGNOSTIC MEASUREMENT TABLE
# ==========================================

class DiagnosticMeasurement(Base):
    __tablename__ = "diagnostic_measurements"

    id = Column(Integer, primary_key=True, index=True)

    # Type of diagnostic test
    test_type = Column(String(100), nullable=False)

    # Date when test was conducted
    test_date = Column(Date, nullable=False)

    # Sample identification
    sample_id = Column(String(100))

    # Parameter being measured
    parameter = Column(String(100), nullable=False)

    # Actual measured value
    measured_value = Column(Float, nullable=False)

    # Unit of measurement
    unit = Column(String(30), nullable=False)

    # Testing laboratory or source
    laboratory = Column(String(150))

    # Standard or methodology used
    test_standard = Column(String(150))

    # Interpretation based on diagnostic evidence
    interpretation = Column(Text)

    # Person who interpreted the result
    interpreted_by = Column(String(100))

    # Reference supporting the interpretation
    interpretation_reference = Column(String(255))

    # Confidence in available data
    data_confidence = Column(
        String(30),
        default="Medium"
    )

    # Asset relationship
    asset_id = Column(
        Integer,
        ForeignKey("assets.id"),
        nullable=False
    )

    asset = relationship(
        "Asset",
        back_populates="diagnostic_measurements"
    )

    # Relationship with risk evidence
    risk_evidence_links = relationship(
        "RiskEvidence",
        back_populates="diagnostic_measurement",
        cascade="all, delete-orphan"
    )


# ==========================================
# 8. RISK EVIDENCE TABLE
# ==========================================

class RiskEvidence(Base):
    __tablename__ = "risk_evidence"

    id = Column(Integer, primary_key=True, index=True)

    risk_assessment_id = Column(
        Integer,
        ForeignKey("risk_assessments.id"),
        nullable=False
    )

    diagnostic_measurement_id = Column(
        Integer,
        ForeignKey("diagnostic_measurements.id"),
        nullable=False
    )

    relevance_note = Column(Text)

    risk_assessment = relationship(
        "RiskAssessment",
        back_populates="evidence_links"
    )

    diagnostic_measurement = relationship(
        "DiagnosticMeasurement",
        back_populates="risk_evidence_links"
    )
