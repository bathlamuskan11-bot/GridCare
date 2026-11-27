
"""
GridCare Risk Assessment Engine

A transparent, likelihood-consequence-based screening model.

The risk index is ordinal. It is NOT a statistical
probability of equipment failure.
"""

LIKELIHOOD_LABELS = {
    1: "Rare",
    2: "Unlikely",
    3: "Possible",
    4: "Likely",
    5: "Almost Certain"
}

CONSEQUENCE_LABELS = {
    1: "Insignificant",
    2: "Minor",
    3: "Moderate",
    4: "Major",
    5: "Catastrophic"
}

# Proposed demonstration guidance.
# These descriptions require equipment-specific
# calibration before operational use.

LIKELIHOOD_GUIDANCE = {
    1: "No significant adverse indicators identified.",
    2: "Limited adverse indicators; deterioration is not established.",
    3: "Some relevant indicators or observations suggest possible deterioration.",
    4: "Multiple significant indicators support a likely failure mode.",
    5: "Severe deterioration or compelling evidence indicates imminent failure."
}

CONSEQUENCE_GUIDANCE = {
    1: "Negligible safety, environmental, network and financial impact.",
    2: "Minor and locally manageable impact.",
    3: "Moderate impact requiring planned intervention.",
    4: "Major impact involving significant disruption or damage.",
    5: "Catastrophic potential involving severe safety, environmental or network consequences."
}


def validate_rating(value, rating_name):
    """
    Validate that a rating is an integer between 1 and 5.
    """

    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError(
            f"{rating_name} must be an integer."
        )

    if value not in range(1, 6):
        raise ValueError(
            f"{rating_name} must be between 1 and 5."
        )


def calculate_risk_index(
    likelihood_rating,
    consequence_rating
):
    """
    Calculate the ordinal screening risk index.

    Formula:
        Risk Index = Likelihood x Consequence

    Range: 1 to 25
    """

    validate_rating(
        likelihood_rating,
        "Likelihood rating"
    )

    validate_rating(
        consequence_rating,
        "Consequence rating"
    )

    return likelihood_rating * consequence_rating


def classify_risk(risk_index):
    """
    Illustrative risk bands.

    These are configurable demonstration bands,
    not universal industry thresholds.
    """

    if isinstance(risk_index, bool) or not isinstance(risk_index, int):
        raise ValueError("Risk index must be an integer.")

    if not 1 <= risk_index <= 25:
        raise ValueError("Risk index must be between 1 and 25.")

    if risk_index <= 4:
        return "Low"

    elif risk_index <= 9:
        return "Moderate"

    elif risk_index <= 16:
        return "High"

    return "Critical"


def serialize_risk_assessment(record):
    """
    Convert a database RiskAssessment record into
    an explainable API response.

    Existing response fields are preserved.
    """

    risk_index = calculate_risk_index(
        record.likelihood_rating,
        record.consequence_rating
    )

    return {
        "id": record.id,
        "asset_id": record.asset_id,
        "failure_mode": record.failure_mode,

        "likelihood_rating": record.likelihood_rating,
        "likelihood_label": LIKELIHOOD_LABELS[
            record.likelihood_rating
        ],
        "likelihood_guidance": LIKELIHOOD_GUIDANCE[
            record.likelihood_rating
        ],

        "consequence_rating": record.consequence_rating,
        "consequence_label": CONSEQUENCE_LABELS[
            record.consequence_rating
        ],
        "consequence_guidance": CONSEQUENCE_GUIDANCE[
            record.consequence_rating
        ],

        "risk_index": risk_index,
        "risk_level": classify_risk(risk_index),

        "risk_interpretation": (
            "Ordinal screening index; not a failure probability."
        ),

        "likelihood_rationale": record.likelihood_rationale,
        "consequence_rationale": record.consequence_rationale,

        "evidence_summary": record.evidence_summary,
        "evidence_reference": record.evidence_reference,

        "methodology_reference": record.methodology_reference,
        "likelihood_horizon": record.likelihood_horizon,

        "assessed_by": record.assessed_by,
        "assessment_date": record.assessment_date,
        "data_confidence": record.data_confidence
    }
