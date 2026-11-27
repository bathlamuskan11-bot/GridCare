
import { useEffect, useMemo, useState } from 'react'

import {
  Activity,
  Plus,
  Search,
  RefreshCw,
  X,
  Save,
  Database,
  ShieldAlert,
  FileCheck,
  TrendingUp,
} from 'lucide-react'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

import {
  getAssets,
  getDiagnosticMeasurements,
  createDiagnosticMeasurement,
  getRiskPriorities,
  createRiskEvidence,
  getRiskAssessmentEvidence,
} from '../services/api'

// Reusable input styling
const inputClass =
  'w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white disabled:bg-slate-100'

// Initial measurement form
const initialForm = {
  asset_id: '',
  test_type: 'Dissolved Gas Analysis (DGA)',
  test_date: new Date().toISOString().slice(0, 10),
  sample_id: '',
  parameter: '',
  measured_value: '',
  unit: 'ppm',
  laboratory: '',
  test_standard: '',
  interpretation: '',
  interpreted_by: '',
  interpretation_reference: '',
  data_confidence: 'Low',
}

function ConfidenceBadge({ confidence }) {
  const styles = {
    High: 'bg-green-100 text-green-700',
    Medium: 'bg-yellow-100 text-yellow-700',
    Low: 'bg-red-100 text-red-700',
  }

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
        styles[confidence] || 'bg-slate-100 text-slate-600'
      }`}
    >
      {confidence || 'Unknown'}
    </span>
  )
}

export default function Diagnostics() {
  // Main data
  const [assets, setAssets] = useState([])
  const [measurements, setMeasurements] = useState([])
  const [risks, setRisks] = useState([])

  // Loading and error states
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Measurement form
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState(initialForm)

  // Search and filters
  const [search, setSearch] = useState('')
  const [testFilter, setTestFilter] = useState('All')

  // Evidence mapping
  const [selectedRiskId, setSelectedRiskId] = useState('')
  const [selectedMeasurementId, setSelectedMeasurementId] = useState('')
  const [relevanceNote, setRelevanceNote] = useState('')
  const [existingEvidence, setExistingEvidence] = useState([])
  const [evidenceLoading, setEvidenceLoading] = useState(false)
  const [evidenceSaving, setEvidenceSaving] = useState(false)
  const [evidenceError, setEvidenceError] = useState('')
  const [evidenceSuccess, setEvidenceSuccess] = useState('')

  // Trend analysis
  const [trendAssetId, setTrendAssetId] = useState('')
  const [trendParameter, setTrendParameter] = useState('')

  // Fetch all required data
  const fetchData = async () => {
    try {
      setLoading(true)
      setError('')

      const [assetData, measurementData, riskData] =
        await Promise.all([
          getAssets(),
          getDiagnosticMeasurements(),
          getRiskPriorities(),
        ])

      setAssets(assetData)
      setMeasurements(measurementData)
      setRisks(riskData)
    } catch (err) {
      console.error('Error fetching diagnostics:', err)
      setError(
        err.response?.data?.detail ||
          'Unable to load diagnostic information. Please check the backend.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Measurement form handling
  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setFormError('')

      const payload = {
        ...formData,
        asset_id: Number(formData.asset_id),
        measured_value: Number(formData.measured_value),
      }

      await createDiagnosticMeasurement(payload)

      setShowForm(false)
      setFormData(initialForm)

      await fetchData()
    } catch (err) {
      console.error('Error creating measurement:', err)

      setFormError(
        err.response?.data?.detail ||
          'Unable to save the diagnostic measurement.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Search and test-type filtering
  const testTypes = useMemo(() => {
    return [
      ...new Set(
        measurements
          .map((item) => item.test_type)
          .filter(Boolean)
      ),
    ]
  }, [measurements])

  const filteredMeasurements = useMemo(() => {
    return measurements.filter((item) => {
      const asset = assets.find(
        (a) => a.id === item.asset_id
      )

      const searchText = search.toLowerCase()

      const matchesSearch =
        !search ||
        item.parameter?.toLowerCase().includes(searchText) ||
        item.test_type?.toLowerCase().includes(searchText) ||
        item.sample_id?.toLowerCase().includes(searchText) ||
        asset?.asset_code?.toLowerCase().includes(searchText) ||
        asset?.name?.toLowerCase().includes(searchText)

      const matchesTest =
        testFilter === 'All' ||
        item.test_type === testFilter

      return matchesSearch && matchesTest
    })
  }, [measurements, assets, search, testFilter])

  // Evidence mapping
  const selectedRisk = risks.find(
    (risk) => String(risk.id) === String(selectedRiskId)
  )

  const selectedMeasurement = measurements.find(
    (measurement) =>
      String(measurement.id) === String(selectedMeasurementId)
  )

  const relevantRisks = risks.filter(
    (risk) =>
      !selectedMeasurement ||
      String(risk.asset_id) === String(selectedMeasurement.asset_id)
  )

  const relevantMeasurements = measurements.filter(
    (measurement) =>
      !selectedRisk ||
      String(measurement.asset_id) === String(selectedRisk.asset_id)
  )

  const fetchExistingEvidence = async (assessmentId) => {
    if (!assessmentId) {
      setExistingEvidence([])
      return
    }

    try {
      setEvidenceLoading(true)
      setEvidenceError('')

      const data = await getRiskAssessmentEvidence(assessmentId)

      setExistingEvidence(data)
    } catch (err) {
      console.error('Error fetching evidence:', err)
      setEvidenceError(
        err.response?.data?.detail ||
          'Unable to load existing evidence links.'
      )
      setExistingEvidence([])
    } finally {
      setEvidenceLoading(false)
    }
  }

  useEffect(() => {
    fetchExistingEvidence(selectedRiskId)
  }, [selectedRiskId])

  const handleCreateEvidence = async (e) => {
    e.preventDefault()

    if (!selectedRiskId || !selectedMeasurementId) {
      setEvidenceError('Please select a risk assessment and measurement.')
      return
    }

    try {
      setEvidenceSaving(true)
      setEvidenceError('')
      setEvidenceSuccess('')

      await createRiskEvidence({
        risk_assessment_id: Number(selectedRiskId),
        diagnostic_measurement_id: Number(selectedMeasurementId),
        relevance_note: relevanceNote,
      })

      setRelevanceNote('')
      setEvidenceSuccess('Evidence successfully linked to the risk assessment.')

      await fetchExistingEvidence(selectedRiskId)
    } catch (err) {
      console.error('Error creating evidence link:', err)

      setEvidenceError(
        err.response?.data?.detail ||
          'Unable to create the evidence link.'
      )
    } finally {
      setEvidenceSaving(false)
    }
  }

  // Diagnostic trend analysis
  const trendParameters = useMemo(() => {
    return [
      ...new Set(
        measurements
          .filter(
            (item) =>
              String(item.asset_id) === String(trendAssetId)
          )
          .map((item) => item.parameter)
          .filter(Boolean)
      ),
    ]
  }, [measurements, trendAssetId])

  const trendMeasurements = useMemo(() => {
    return measurements
      .filter(
        (item) =>
          String(item.asset_id) === String(trendAssetId) &&
          item.parameter === trendParameter
      )
      .sort(
        (a, b) =>
          new Date(a.test_date) - new Date(b.test_date)
      )
      .map((item) => ({
        date: item.test_date,
        value: Number(item.measured_value),
        unit: item.unit,
        sampleId: item.sample_id,
      }))
  }, [measurements, trendAssetId, trendParameter])

  const latestTrendValue =
    trendMeasurements.length > 0
      ? trendMeasurements[trendMeasurements.length - 1]
      : null

  const previousTrendValue =
    trendMeasurements.length > 1
      ? trendMeasurements[trendMeasurements.length - 2]
      : null

  const trendDirection = !previousTrendValue
    ? 'Not enough data'
    : latestTrendValue.value > previousTrendValue.value
      ? 'Increasing'
      : latestTrendValue.value < previousTrendValue.value
        ? 'Decreasing'
        : 'Unchanged'

  // Summary metrics
  const totalMeasurements = measurements.length

  const assetsCovered = new Set(
    measurements.map((item) => item.asset_id)
  ).size

  const totalTestTypes = testTypes.length

  // Loading screen
  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <RefreshCw className="animate-spin text-blue-600 mr-3" />
        <span className="text-slate-500 text-sm">
          Loading diagnostic data...
        </span>
      </div>
    )
  }

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Diagnostics & Evidence
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Manage diagnostic measurements, connect evidence to risk assessments,
            and analyse measurement trends.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchData}
            className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-lg text-sm font-semibold hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={() => {
              setFormError('')
              setShowForm(true)
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
          >
            <Plus size={16} />
            Add Measurement
          </button>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm">
          {error}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Total Measurements
            </p>
            <Activity className="text-blue-600" size={20} />
          </div>

          <p className="text-3xl font-bold text-slate-900 mt-3">
            {totalMeasurements}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Assets Covered
            </p>
            <Database className="text-purple-600" size={20} />
          </div>

          <p className="text-3xl font-bold text-slate-900 mt-3">
            {assetsCovered}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Diagnostic Test Types
            </p>
            <FileCheck className="text-green-600" size={20} />
          </div>

          <p className="text-3xl font-bold text-slate-900 mt-3">
            {totalTestTypes}
          </p>
        </div>

      </div>

      {/* Measurement history */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">

        <div className="p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">
            Diagnostic Measurement History
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Recorded diagnostic test results for registered assets.
          </p>
        </div>

        <div className="p-5 flex flex-col sm:flex-row gap-3">

          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search asset, parameter, sample..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            value={testFilter}
            onChange={(e) => setTestFilter(e.target.value)}
            className={`${inputClass} sm:w-64`}
          >
            <option value="All">All Test Types</option>

            {testTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">

            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Asset</th>
                <th className="px-5 py-3 font-semibold">Test Type</th>
                <th className="px-5 py-3 font-semibold">Parameter</th>
                <th className="px-5 py-3 font-semibold">Value</th>
                <th className="px-5 py-3 font-semibold">Test Date</th>
                <th className="px-5 py-3 font-semibold">Laboratory</th>
                <th className="px-5 py-3 font-semibold">Confidence</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {filteredMeasurements.map((item) => {
                const asset = assets.find(
                  (a) => a.id === item.asset_id
                )

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {asset?.asset_code || `Asset ${item.asset_id}`}
                      </p>
                      <p className="text-xs text-slate-500">
                        {asset?.name || 'Unknown asset'}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {item.test_type}
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-800">
                      {item.parameter}
                    </td>

                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {item.measured_value} {item.unit}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {item.test_date}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {item.laboratory || '—'}
                    </td>

                    <td className="px-5 py-4">
                      <ConfidenceBadge confidence={item.data_confidence} />
                    </td>
                  </tr>
                )
              })}

              {filteredMeasurements.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    className="text-center py-12 text-slate-500"
                  >
                    No diagnostic measurements found.
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 text-xs text-slate-500">
          Showing {filteredMeasurements.length} of {measurements.length} measurements
        </div>

      </div>

      {/* Risk Evidence Mapping */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">

        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ShieldAlert className="text-orange-600" size={20} />

            <h2 className="font-bold text-slate-900">
              Risk Evidence Mapping
            </h2>
          </div>

          <p className="text-sm text-slate-500 mt-1">
            Link diagnostic measurements to relevant risk assessments.
          </p>
        </div>

        <div className="p-5 space-y-5">

          <form
            onSubmit={handleCreateEvidence}
            className="space-y-4"
          >

            <div>
              <label className="block text-sm font-semibold mb-1.5">
                Select Risk Assessment
              </label>

              <select
                value={selectedRiskId}
                onChange={(e) => {
                  setSelectedRiskId(e.target.value)
                  setSelectedMeasurementId('')
                }}
                className={inputClass}
                required
              >
                <option value="">Choose a risk assessment</option>

                {risks.map((risk) => {
                  const asset = assets.find(
                    (a) => a.id === risk.asset_id
                  )

                  return (
                    <option key={risk.id} value={risk.id}>
                      {asset?.asset_code || `Asset ${risk.asset_id}`} -
                      {' '}{risk.failure_mode} (Risk: {risk.risk_index})
                    </option>
                  )
                })}
              </select>
            </div>

            {selectedRisk && (
              <div className="bg-orange-50 border border-orange-100 rounded-lg p-4">
                <p className="font-semibold text-sm text-slate-800">
                  {selectedRisk.failure_mode}
                </p>

                <p className="text-xs text-slate-600 mt-2">
                  Risk Index: {selectedRisk.risk_index} / 25
                </p>

                <p className="text-xs text-slate-600 mt-1">
                  Likelihood: {selectedRisk.likelihood_label}
                  {' '}| Consequence: {selectedRisk.consequence_label}
                </p>

                <p className="text-xs text-slate-600 mt-1">
                  Confidence: {selectedRisk.data_confidence}
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold mb-1.5">
                Select Diagnostic Measurement
              </label>

              <select
                value={selectedMeasurementId}
                onChange={(e) => setSelectedMeasurementId(e.target.value)}
                className={inputClass}
                disabled={!selectedRiskId}
                required
              >
                <option value="">Choose a measurement</option>

                {relevantMeasurements.map((measurement) => (
                  <option
                    key={measurement.id}
                    value={measurement.id}
                  >
                    {measurement.parameter} - {measurement.measured_value}
                    {' '}{measurement.unit} ({measurement.test_date})
                  </option>
                ))}
              </select>
            </div>

            {selectedMeasurement && (
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
                <p className="font-semibold text-sm text-slate-800">
                  Selected Measurement
                </p>

                <p className="text-sm text-slate-600 mt-2">
                  {selectedMeasurement.test_type}
                </p>

                <p className="text-sm text-slate-600 mt-1">
                  {selectedMeasurement.parameter}: {' '}
                  {selectedMeasurement.measured_value} {selectedMeasurement.unit}
                </p>

                <p className="text-xs text-slate-500 mt-1">
                  Test date: {selectedMeasurement.test_date}
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold mb-1.5">
                Relevance Note
              </label>

              <textarea
                value={relevanceNote}
                onChange={(e) => setRelevanceNote(e.target.value)}
                rows={3}
                placeholder="Explain why this measurement is relevant to the selected risk..."
                className={inputClass}
              />
            </div>

            {evidenceError && (
              <p className="text-sm text-red-600">
                {evidenceError}
              </p>
            )}

            {evidenceSuccess && (
              <p className="text-sm text-green-700">
                {evidenceSuccess}
              </p>
            )}

            <button
              type="submit"
              disabled={evidenceSaving || !selectedRiskId || !selectedMeasurementId}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              <FileCheck size={16} />
              {evidenceSaving ? 'Linking Evidence...' : 'Link Evidence'}
            </button>

          </form>

          {/* Existing evidence */}
          <div className="border-t border-slate-100 pt-5">

            <h3 className="font-semibold text-slate-800 mb-3">
              Existing Evidence Links
            </h3>

            {!selectedRiskId ? (
              <p className="text-sm text-slate-500">
                Select a risk assessment to view its linked evidence.
              </p>
            ) : evidenceLoading ? (
              <p className="text-sm text-slate-500">
                Loading evidence...
              </p>
            ) : evidenceError ? (
              <p className="text-sm text-red-600">
                {evidenceError}
              </p>
            ) : existingEvidence.length === 0 ? (
              <p className="text-sm text-slate-500 bg-slate-50 rounded-lg p-4">
                No diagnostic measurements have been linked to this risk assessment yet.
              </p>
            ) : (
              <div className="space-y-3">
                {existingEvidence.map((evidence) => {
                  const measurement = measurements.find(
                    (item) =>
                      item.id === evidence.diagnostic_measurement_id
                  )

                  return (
                    <div
                      key={evidence.id}
                      className="border border-slate-200 rounded-lg p-4"
                    >
                      <div className="flex items-center gap-2">
                        <FileCheck
                          size={17}
                          className="text-green-600"
                        />

                        <p className="font-semibold text-sm text-slate-800">
                          {measurement
                            ? `${measurement.parameter}: ${measurement.measured_value} ${measurement.unit}`
                            : `Measurement ID ${evidence.diagnostic_measurement_id}`}
                        </p>
                      </div>

                      {measurement && (
                        <p className="text-xs text-slate-500 mt-2">
                          {measurement.test_type} | {measurement.test_date}
                        </p>
                      )}

                      <p className="text-sm text-slate-600 mt-2">
                        {evidence.relevance_note || 'No relevance note provided.'}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}

          </div>

        </div>
      </div>

      {/* Diagnostic Trend Analysis */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">

        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <TrendingUp className="text-blue-600" size={20} />

            <h2 className="font-bold text-slate-900">
              Diagnostic Trend Analysis
            </h2>
          </div>

          <p className="text-sm text-slate-500 mt-1">
            Monitor changes in diagnostic measurements over time.
          </p>
        </div>

        <div className="p-5 space-y-5">

          {/* Trend filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            <div>
              <label className="block text-sm font-semibold mb-1.5">
                Select Asset
              </label>

              <select
                value={trendAssetId}
                onChange={(e) => {
                  setTrendAssetId(e.target.value)
                  setTrendParameter('')
                }}
                className={inputClass}
              >
                <option value="">Choose an asset</option>

                {assets.map((asset) => (
                  <option key={asset.id} value={asset.id}>
                    {asset.asset_code} - {asset.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5">
                Select Parameter
              </label>

              <select
                value={trendParameter}
                onChange={(e) => setTrendParameter(e.target.value)}
                className={inputClass}
                disabled={!trendAssetId}
              >
                <option value="">Choose a parameter</option>

                {trendParameters.map((parameter) => (
                  <option key={parameter} value={parameter}>
                    {parameter}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Trend summary */}
          {trendMeasurements.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-xs text-slate-500">
                  Recorded Measurements
                </p>

                <p className="text-2xl font-bold mt-1 text-slate-900">
                  {trendMeasurements.length}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-xs text-slate-500">
                  Latest Recorded Value
                </p>

                <p className="text-2xl font-bold mt-1 text-slate-900">
                  {latestTrendValue.value} {latestTrendValue.unit}
                </p>

                <p className="text-xs text-slate-500 mt-1">
                  {latestTrendValue.date}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-xs text-slate-500">
                  Change from Previous Record
                </p>

                <p className="text-lg font-bold mt-2 text-slate-900">
                  {trendDirection}
                </p>
              </div>

            </div>
          )}

          {/* Trend chart */}
          {!trendAssetId || !trendParameter ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl">
              <Activity
                size={35}
                className="mx-auto text-slate-300 mb-3"
              />

              <p className="font-semibold text-slate-700">
                Select an asset and parameter
              </p>

              <p className="text-sm text-slate-500 mt-1">
                Choose the measurement you want to analyse.
              </p>
            </div>
          ) : trendMeasurements.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl">
              <Activity
                size={35}
                className="mx-auto text-slate-300 mb-3"
              />

              <p className="font-semibold text-slate-700">
                No measurements available
              </p>

              <p className="text-sm text-slate-500 mt-1">
                Add diagnostic records for this parameter to generate a trend.
              </p>
            </div>
          ) : (
            <div className="space-y-3">

              <h3 className="text-sm font-semibold text-slate-700">
                {trendParameter} over time
              </h3>

              <div className="w-full h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={trendMeasurements}
                    margin={{
                      top: 10,
                      right: 25,
                      left: 5,
                      bottom: 10,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11 }}
                    />

                    <YAxis
                      tick={{ fontSize: 11 }}
                      label={{
                        value: latestTrendValue.unit,
                        angle: -90,
                        position: 'insideLeft',
                      }}
                    />

                    <Tooltip
                      formatter={(value) => [
                        `${value} ${latestTrendValue.unit}`,
                        trendParameter,
                      ]}
                      labelFormatter={(label) => `Test date: ${label}`}
                    />

                    <Legend />

                    <Line
                      type="monotone"
                      dataKey="value"
                      name={trendParameter}
                      stroke="#2563eb"
                      strokeWidth={3}
                      activeDot={{ r: 7 }}
                      dot={{ r: 5 }}
                    />

                  </LineChart>
                </ResponsiveContainer>
              </div>

              <p className="text-xs text-slate-500">
                This chart displays recorded measurements only. An increasing
                or decreasing trend is not, by itself, a diagnosis or an alarm.
                Interpretation requires equipment-specific engineering review.
              </p>

            </div>
          )}

        </div>
      </div>

      {/* Add Measurement Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">

          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">

            <div className="sticky top-0 bg-white border-b border-slate-100 p-5 flex items-center justify-between z-10">

              <div>
                <h2 className="font-bold text-lg text-slate-900">
                  Add Diagnostic Measurement
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Record a diagnostic test result for an asset.
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className="p-2 hover:bg-slate-100 rounded-lg"
              >
                <X size={20} />
              </button>

            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-5">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Asset
                  </label>

                  <select
                    name="asset_id"
                    value={formData.asset_id}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  >
                    <option value="">Select an asset</option>

                    {assets.map((asset) => (
                      <option key={asset.id} value={asset.id}>
                        {asset.asset_code} - {asset.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Test Type
                  </label>

                  <select
                    name="test_type"
                    value={formData.test_type}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  >
                    <option value="Dissolved Gas Analysis (DGA)">
                      Dissolved Gas Analysis (DGA)
                    </option>
                    <option value="Oil Quality Analysis">
                      Oil Quality Analysis
                    </option>
                    <option value="Thermography">
                      Thermography
                    </option>
                    <option value="Partial Discharge">
                      Partial Discharge
                    </option>
                    <option value="Insulation Resistance">
                      Insulation Resistance
                    </option>
                    <option value="Contact Resistance">
                      Contact Resistance
                    </option>
                    <option value="Other">
                      Other
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Test Date
                  </label>

                  <input
                    type="date"
                    name="test_date"
                    value={formData.test_date}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Sample ID
                  </label>

                  <input
                    name="sample_id"
                    value={formData.sample_id}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="e.g. SAMPLE-TR001-001"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Parameter
                  </label>

                  <input
                    name="parameter"
                    value={formData.parameter}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="e.g. Hydrogen (H2)"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">

                  <div>
                    <label className="block text-sm font-semibold mb-1.5">
                      Measured Value
                    </label>

                    <input
                      type="number"
                      step="any"
                      name="measured_value"
                      value={formData.measured_value}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="103"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-1.5">
                      Unit
                    </label>

                    <input
                      name="unit"
                      value={formData.unit}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="ppm"
                      required
                    />
                  </div>

                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Laboratory
                  </label>

                  <input
                    name="laboratory"
                    value={formData.laboratory}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="Laboratory name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Test Standard
                  </label>

                  <input
                    name="test_standard"
                    value={formData.test_standard}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="e.g. IEC 60599:2022"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Interpreted By
                  </label>

                  <input
                    name="interpreted_by"
                    value={formData.interpreted_by}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="Assessor name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Interpretation Reference
                  </label>

                  <input
                    name="interpretation_reference"
                    value={formData.interpretation_reference}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="Report reference"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Data Confidence
                  </label>

                  <select
                    name="data_confidence"
                    value={formData.data_confidence}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  Interpretation
                </label>

                <textarea
                  name="interpretation"
                  value={formData.interpretation}
                  onChange={handleChange}
                  rows={3}
                  className={inputClass}
                  placeholder="Enter the interpretation, limitations, and relevant observations..."
                />
              </div>

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2.5 border border-slate-200 rounded-lg text-sm font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? 'Saving...' : 'Save Measurement'}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  )
}
