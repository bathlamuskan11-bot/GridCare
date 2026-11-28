
import axios from 'axios'

// Create one reusable connection to our FastAPI backend
const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Fetch all electrical assets
export const getAssets = async () => {
  const response = await api.get('/assets/')
  return response.data
}

// Fetch risk assessment records
export const getRiskPriorities = async () => {
  const response = await api.get('/risk-priorities/')
  return response.data
}

// Fetch maintenance plans
export const getMaintenancePlans = async () => {
  const response = await api.get('/maintenance-plans/')
  return response.data
}

// Create a new electrical asset
export const createAsset = async (assetData) => {
  const response = await api.post('/assets/', assetData)
  return response.data
}

export const getAssetOverview = async (assetId) => {
  const response = await api.get(`/assets/${assetId}/overview/`)
  return response.data
}

export const getDiagnosticMeasurements = async () => {
  const response = await api.get('/diagnostic-measurements/')
  return response.data
}

export const createDiagnosticMeasurement = async (measurementData) => {
  const response = await api.post(
    '/diagnostic-measurements/',
    measurementData
  )
  return response.data
}

export const getAssetDiagnosticMeasurements = async (assetId) => {
  const response = await api.get(
    `/assets/${assetId}/diagnostic-measurements/`
  )
  return response.data
}

export const createRiskEvidence = async (evidenceData) => {
  const response = await api.post('/risk-evidence/', evidenceData)
  return response.data
}

export const getRiskAssessmentEvidence = async (assessmentId) => {
  const response = await api.get(
    `/risk-assessments/${assessmentId}/evidence/`
  )
  return response.data
}

export const createMaintenancePlan = async (planData) => {
  const response = await api.post('/maintenance-plans/', planData)
  return response.data
}

export const updateMaintenancePlan = async (planId, updateData) => {
  const response = await api.patch(
    `/maintenance-plans/${planId}`,
    updateData
  )
  return response.data
}

// ==========================================
// MAINTENANCE HISTORY
// ==========================================

// Fetch all historical maintenance records
export const getMaintenanceRecords = async () => {
  const response = await api.get('/maintenance-records/')
  return response.data
}

// Create a historical maintenance record
export const createMaintenanceRecord = async (recordData) => {
  const response = await api.post('/maintenance-records/', recordData)
  return response.data
}

export const getSubstations = async () => {
  const response = await api.get('/substations/')
  return response.data
}

export const createSubstation = async (substationData) => {
  const response = await api.post('/substations/', substationData)
  return response.data
}
