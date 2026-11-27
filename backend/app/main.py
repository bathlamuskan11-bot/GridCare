
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.database import engine, Base, get_db
from app import models, schemas
from app.riskengine import (
    calculate_risk_index,
    serialize_risk_assessment
)


# ==========================================
# DATABASE INITIALIZATION
# ==========================================

Base.metadata.create_all(bind=engine)


# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="GridCare API",
    description="Electrical Asset Inventory and Maintenance Planner",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# BASIC ROUTES
# ==========================================

@app.get("/")
def home():
    return {
        "message": "Welcome to GridCare API",
        "status": "Running successfully"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/api/database-status")
def database_status():
    return {
        "database": "SQLite",
        "status": "Connected",
        "tables": list(Base.metadata.tables.keys())
    }


# ==========================================
# SUBSTATION APIs
# ==========================================

@app.post(
    "/api/substations/",
    response_model=schemas.SubstationResponse
)
def create_substation(
    substation: schemas.SubstationCreate,
    db: Session = Depends(get_db)
):
    db_substation = models.Substation(
        name=substation.name,
        location=substation.location,
        voltage_level=substation.voltage_level
    )

    db.add(db_substation)
    db.commit()
    db.refresh(db_substation)

    return db_substation


@app.get(
    "/api/substations/",
    response_model=list[schemas.SubstationResponse]
)
def get_substations(db: Session = Depends(get_db)):
    return db.query(models.Substation).all()


# ==========================================
# ASSET APIs
# ==========================================

@app.post(
    "/api/assets/",
    response_model=schemas.AssetResponse
)
def create_asset(
    asset: schemas.AssetCreate,
    db: Session = Depends(get_db)
):
    substation = db.query(models.Substation).filter(
        models.Substation.id == asset.substation_id
    ).first()

    if not substation:
        raise HTTPException(
            status_code=404,
            detail="Substation not found"
        )

    existing_asset = db.query(models.Asset).filter(
        models.Asset.asset_code == asset.asset_code
    ).first()

    if existing_asset:
        raise HTTPException(
            status_code=400,
            detail="Asset code already exists"
        )

    db_asset = models.Asset(**asset.model_dump())

    db.add(db_asset)
    db.commit()
    db.refresh(db_asset)

    return db_asset


@app.get(
    "/api/assets/",
    response_model=list[schemas.AssetResponse]
)
def get_assets(db: Session = Depends(get_db)):
    return db.query(models.Asset).all()


@app.get(
    "/api/assets/{asset_id}",
    response_model=schemas.AssetResponse
)
def get_asset(
    asset_id: int,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    return asset


# ==========================================
# UPDATE ASSET API
# ==========================================

@app.patch(
    "/api/assets/{asset_id}",
    response_model=schemas.AssetResponse
)
def update_asset(
    asset_id: int,
    asset_update: schemas.AssetUpdate,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    update_data = asset_update.model_dump(
        exclude_unset=True
    )

    if (
        "substation_id" in update_data
        and update_data["substation_id"] is not None
    ):
        substation = db.query(models.Substation).filter(
            models.Substation.id == update_data["substation_id"]
        ).first()

        if not substation:
            raise HTTPException(
                status_code=404,
                detail="Substation not found"
            )

    if "asset_code" in update_data:
        existing_asset = db.query(models.Asset).filter(
            models.Asset.asset_code == update_data["asset_code"],
            models.Asset.id != asset_id
        ).first()

        if existing_asset:
            raise HTTPException(
                status_code=400,
                detail="Asset code already exists"
            )

    for key, value in update_data.items():
        setattr(asset, key, value)

    db.commit()
    db.refresh(asset)

    return asset


# ==========================================
# DELETE ASSET API
# ==========================================

@app.delete("/api/assets/{asset_id}")
def delete_asset(
    asset_id: int,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    db.delete(asset)
    db.commit()

    return {
        "message": "Asset deleted successfully",
        "asset_id": asset_id
    }


# ==========================================
# CONDITION ASSESSMENT APIs
# ==========================================

@app.post(
    "/api/assessments/",
    response_model=schemas.AssessmentResponse
)
def create_assessment(
    assessment: schemas.AssessmentCreate,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == assessment.asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    db_assessment = models.ConditionAssessment(
        **assessment.model_dump()
    )

    db.add(db_assessment)
    db.commit()
    db.refresh(db_assessment)

    asset.condition = assessment.observed_condition
    db.commit()

    return db_assessment


@app.get(
    "/api/assessments/",
    response_model=list[schemas.AssessmentResponse]
)
def get_assessments(db: Session = Depends(get_db)):
    return db.query(models.ConditionAssessment).all()


@app.get(
    "/api/assets/{asset_id}/assessments/",
    response_model=list[schemas.AssessmentResponse]
)
def get_asset_assessments(
    asset_id: int,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    return db.query(models.ConditionAssessment).filter(
        models.ConditionAssessment.asset_id == asset_id
    ).order_by(
        models.ConditionAssessment.assessment_date.desc()
    ).all()


# ==========================================
# MAINTENANCE HISTORY APIs
# ==========================================

@app.post(
    "/api/maintenance-records/",
    response_model=schemas.MaintenanceRecordResponse
)
def create_maintenance_record(
    record: schemas.MaintenanceRecordCreate,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == record.asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    db_record = models.MaintenanceRecord(
        **record.model_dump()
    )

    db.add(db_record)
    db.commit()
    db.refresh(db_record)

    return db_record


@app.get(
    "/api/maintenance-records/",
    response_model=list[schemas.MaintenanceRecordResponse]
)
def get_maintenance_records(db: Session = Depends(get_db)):
    return db.query(models.MaintenanceRecord).all()


@app.get(
    "/api/assets/{asset_id}/maintenance-history/",
    response_model=list[schemas.MaintenanceRecordResponse]
)
def get_asset_maintenance_history(
    asset_id: int,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    return db.query(models.MaintenanceRecord).filter(
        models.MaintenanceRecord.asset_id == asset_id
    ).order_by(
        models.MaintenanceRecord.maintenance_date.desc()
    ).all()


# ==========================================
# MAINTENANCE PLANNER APIs
# ==========================================

@app.post(
    "/api/maintenance-plans/",
    response_model=schemas.MaintenancePlanResponse
)
def create_maintenance_plan(
    plan: schemas.MaintenancePlanCreate,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == plan.asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    db_plan = models.MaintenancePlan(
        **plan.model_dump()
    )

    db.add(db_plan)
    db.commit()
    db.refresh(db_plan)

    return db_plan


@app.get(
    "/api/maintenance-plans/",
    response_model=list[schemas.MaintenancePlanResponse]
)
def get_maintenance_plans(db: Session = Depends(get_db)):
    return db.query(models.MaintenancePlan).all()


@app.get(
    "/api/assets/{asset_id}/maintenance-plans/",
    response_model=list[schemas.MaintenancePlanResponse]
)
def get_asset_maintenance_plans(
    asset_id: int,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    return db.query(models.MaintenancePlan).filter(
        models.MaintenancePlan.asset_id == asset_id
    ).all()


@app.patch(
    "/api/maintenance-plans/{plan_id}",
    response_model=schemas.MaintenancePlanResponse
)
def update_maintenance_plan(
    plan_id: int,
    plan_update: schemas.MaintenancePlanUpdate,
    db: Session = Depends(get_db)
):
    plan = db.query(models.MaintenancePlan).filter(
        models.MaintenancePlan.id == plan_id
    ).first()

    if not plan:
        raise HTTPException(
            status_code=404,
            detail="Maintenance plan not found"
        )

    update_data = plan_update.model_dump(
        exclude_unset=True
    )

    for key, value in update_data.items():
        setattr(plan, key, value)

    db.commit()
    db.refresh(plan)

    return plan


# ==========================================
# RISK ASSESSMENT APIs
# ==========================================

@app.post(
    "/api/risk-assessments/",
    response_model=schemas.RiskAssessmentResponse
)
def create_risk_assessment(
    assessment: schemas.RiskAssessmentCreate,
    db: Session = Depends(get_db)
):
    # 1. Verify that the asset exists

    asset = db.query(models.Asset).filter(
        models.Asset.id == assessment.asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    # 2. Collect the four consequence dimensions

    consequence_dimensions = {
        "Safety": assessment.safety_consequence,
        "Environmental": assessment.environmental_consequence,
        "Network": assessment.network_consequence,
        "Financial": assessment.financial_consequence
    }

    # 3. Use the highest consequence dimension
    # This is GridCare's proposed conservative
    # screening rule, not a universal standard formula.

    overall_consequence = max(
        consequence_dimensions.values()
    )

    # 4. Generate an explanation

    overall_consequence_rationale = (
        f"Overall consequence rating: {overall_consequence}. "
        f"Calculated using the highest applicable dimension. "
        f"Safety: {assessment.safety_consequence}. "
        f"Environmental: {assessment.environmental_consequence}. "
        f"Network: {assessment.network_consequence}. "
        f"Financial: {assessment.financial_consequence}."
    )

    # 5. Prepare data for database insertion

    assessment_data = assessment.model_dump(
        exclude={
            "consequence_rating",
            "consequence_rationale"
        }
    )

    assessment_data["consequence_rating"] = (
        overall_consequence
    )

    assessment_data["consequence_rationale"] = (
        overall_consequence_rationale
    )

    # 6. Save the risk assessment

    new_assessment = models.RiskAssessment(
        **assessment_data
    )

    db.add(new_assessment)
    db.commit()
    db.refresh(new_assessment)

    # 7. Return the serialized result

    return serialize_risk_assessment(new_assessment)


@app.get("/api/risk-assessments/")
def get_all_risk_assessments(
    db: Session = Depends(get_db)
):
    records = db.query(
        models.RiskAssessment
    ).all()

    return [
        serialize_risk_assessment(record)
        for record in records
    ]


@app.get("/api/assets/{asset_id}/risk-assessments/")
def get_asset_risk_history(
    asset_id: int,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    records = db.query(
        models.RiskAssessment
    ).filter(
        models.RiskAssessment.asset_id == asset_id
    ).order_by(
        models.RiskAssessment.assessment_date.desc()
    ).all()

    return [
        serialize_risk_assessment(record)
        for record in records
    ]


@app.get("/api/risk-priorities/")
def get_risk_priorities(
    db: Session = Depends(get_db)
):
    records = db.query(
        models.RiskAssessment
    ).all()

    ranked_records = sorted(
        records,
        key=lambda record: calculate_risk_index(
            record.likelihood_rating,
            record.consequence_rating
        ),
        reverse=True
    )

    return [
        serialize_risk_assessment(record)
        for record in ranked_records
    ]


# ==========================================
# DIAGNOSTIC MEASUREMENT APIs
# ==========================================

@app.post(
    "/api/diagnostic-measurements/",
    response_model=schemas.DiagnosticMeasurementResponse
)
def create_diagnostic_measurement(
    measurement: schemas.DiagnosticMeasurementCreate,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == measurement.asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    new_measurement = models.DiagnosticMeasurement(
        **measurement.model_dump()
    )

    db.add(new_measurement)
    db.commit()
    db.refresh(new_measurement)

    return new_measurement


@app.get("/api/diagnostic-measurements/")
def get_all_diagnostic_measurements(
    db: Session = Depends(get_db)
):
    return db.query(
        models.DiagnosticMeasurement
    ).all()


@app.get("/api/assets/{asset_id}/diagnostic-measurements/")
def get_asset_diagnostic_history(
    asset_id: int,
    db: Session = Depends(get_db)
):
    asset = db.query(models.Asset).filter(
        models.Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    return db.query(
        models.DiagnosticMeasurement
    ).filter(
        models.DiagnosticMeasurement.asset_id == asset_id
    ).order_by(
        models.DiagnosticMeasurement.test_date.desc()
    ).all()


@app.get(
    "/api/diagnostic-measurements/{measurement_id}",
    response_model=schemas.DiagnosticMeasurementResponse
)
def get_diagnostic_measurement(
    measurement_id: int,
    db: Session = Depends(get_db)
):
    measurement = db.query(
        models.DiagnosticMeasurement
    ).filter(
        models.DiagnosticMeasurement.id == measurement_id
    ).first()

    if not measurement:
        raise HTTPException(
            status_code=404,
            detail="Diagnostic measurement not found"
        )

    return measurement


# ==========================================
# RISK EVIDENCE APIs
# ==========================================

@app.post(
    "/api/risk-evidence/",
    response_model=schemas.RiskEvidenceResponse
)
def link_risk_evidence(
    evidence: schemas.RiskEvidenceCreate,
    db: Session = Depends(get_db)
):
    risk_assessment = db.query(
        models.RiskAssessment
    ).filter(
        models.RiskAssessment.id == evidence.risk_assessment_id
    ).first()

    if not risk_assessment:
        raise HTTPException(
            status_code=404,
            detail="Risk assessment not found"
        )

    measurement = db.query(
        models.DiagnosticMeasurement
    ).filter(
        models.DiagnosticMeasurement.id
        == evidence.diagnostic_measurement_id
    ).first()

    if not measurement:
        raise HTTPException(
            status_code=404,
            detail="Diagnostic measurement not found"
        )

    if risk_assessment.asset_id != measurement.asset_id:
        raise HTTPException(
            status_code=400,
            detail=(
                "Risk assessment and diagnostic measurement "
                "must belong to the same asset"
            )
        )

    existing_link = db.query(
        models.RiskEvidence
    ).filter(
        models.RiskEvidence.risk_assessment_id
        == evidence.risk_assessment_id,
        models.RiskEvidence.diagnostic_measurement_id
        == evidence.diagnostic_measurement_id
    ).first()

    if existing_link:
        raise HTTPException(
            status_code=409,
            detail="This diagnostic measurement is already linked"
        )

    new_link = models.RiskEvidence(
        **evidence.model_dump()
    )

    db.add(new_link)
    db.commit()
    db.refresh(new_link)

    return new_link


@app.get("/api/risk-assessments/{assessment_id}/evidence/")
def get_risk_assessment_evidence(
    assessment_id: int,
    db: Session = Depends(get_db)
):
    assessment = db.query(
        models.RiskAssessment
    ).filter(
        models.RiskAssessment.id == assessment_id
    ).first()

    if not assessment:
        raise HTTPException(
            status_code=404,
            detail="Risk assessment not found"
        )

    links = db.query(
        models.RiskEvidence
    ).filter(
        models.RiskEvidence.risk_assessment_id == assessment_id
    ).all()

    return [
        {
            "link_id": link.id,
            "risk_assessment_id": link.risk_assessment_id,
            "diagnostic_measurement_id": (
                link.diagnostic_measurement_id
            ),
            "relevance_note": link.relevance_note,
            "measurement": {
                "parameter": link.diagnostic_measurement.parameter,
                "value": link.diagnostic_measurement.measured_value,
                "unit": link.diagnostic_measurement.unit,
                "test_date": link.diagnostic_measurement.test_date,
                "sample_id": link.diagnostic_measurement.sample_id
            }
        }
        for link in links
    ]


# ==========================================
# COMPLETE ASSET OVERVIEW API
# ==========================================

@app.get("/api/assets/{asset_id}/overview/")
def get_asset_overview(
    asset_id: int,
    db: Session = Depends(get_db)
):
    # 1. Find the asset

    asset = db.query(models.Asset).filter(
        models.Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Asset not found"
        )

    # 2. Retrieve diagnostic measurements

    measurements = db.query(
        models.DiagnosticMeasurement
    ).filter(
        models.DiagnosticMeasurement.asset_id == asset_id
    ).order_by(
        models.DiagnosticMeasurement.test_date.desc()
    ).all()

    # 3. Retrieve risk assessments

    risk_records = db.query(
        models.RiskAssessment
    ).filter(
        models.RiskAssessment.asset_id == asset_id
    ).all()

    # 4. Retrieve maintenance records

    maintenance_records = db.query(
        models.MaintenanceRecord
    ).filter(
        models.MaintenanceRecord.asset_id == asset_id
    ).order_by(
        models.MaintenanceRecord.maintenance_date.desc()
    ).all()

    # 5. Retrieve maintenance plans

    maintenance_plans = db.query(
        models.MaintenancePlan
    ).filter(
        models.MaintenancePlan.asset_id == asset_id
    ).order_by(
        models.MaintenancePlan.planned_date.asc()
    ).all()

    # 6. Prepare risk assessments with supporting evidence

    risk_details = []

    for record in risk_records:

        evidence_links = db.query(
            models.RiskEvidence
        ).filter(
            models.RiskEvidence.risk_assessment_id == record.id
        ).all()

        supporting_evidence = []

        for link in evidence_links:
            measurement = link.diagnostic_measurement

            supporting_evidence.append({
                "measurement_id": measurement.id,
                "parameter": measurement.parameter,
                "measured_value": measurement.measured_value,
                "unit": measurement.unit,
                "test_type": measurement.test_type,
                "test_date": measurement.test_date,
                "relevance_note": link.relevance_note
            })

        risk_details.append({
            **serialize_risk_assessment(record),
            "supporting_evidence": supporting_evidence
        })

    # 7. Rank individual failure-mode assessments

    risk_details.sort(
        key=lambda item: item["risk_index"],
        reverse=True
    )

    # 8. Return complete asset overview

    return {
        "asset": {
            "id": asset.id,
            "asset_code": asset.asset_code,
            "name": asset.name,
            "asset_type": asset.asset_type,
            "manufacturer": asset.manufacturer,
            "model": asset.model,
            "installation_date": asset.installation_date,
            "condition": asset.condition,
            "criticality": asset.criticality,
            "substation_id": asset.substation_id
        },

        "diagnostic_measurements": [
            {
                "id": item.id,
                "test_type": item.test_type,
                "test_date": item.test_date,
                "parameter": item.parameter,
                "measured_value": item.measured_value,
                "unit": item.unit,
                "sample_id": item.sample_id,
                "interpretation": item.interpretation,
                "data_confidence": item.data_confidence
            }
            for item in measurements
        ],

        "risk_assessments": risk_details,

        "maintenance_history": [
            {
                "id": item.id,
                "maintenance_date": item.maintenance_date,
                "activity_type": item.activity_type,
                "description": item.description,
                "failure_reported": item.failure_reported
            }
            for item in maintenance_records
        ],

        "maintenance_plans": [
            {
                "id": item.id,
                "recommended_action": item.recommended_action,
                "priority": item.priority,
                "planned_date": item.planned_date,
                "status": item.status,
                "reasoning": item.reasoning
            }
            for item in maintenance_plans
        ],

        "summary": {
            "total_diagnostic_measurements": len(measurements),
            "total_risk_assessments": len(risk_records),
            "total_maintenance_records": len(maintenance_records),
            "total_maintenance_plans": len(maintenance_plans)
        }
    }
