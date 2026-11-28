
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Activity,
  ShieldAlert,
  Wrench,
  ClipboardList,
  CalendarDays,
  Database,
  Info,
  Clock,
} from 'lucide-react'
import { getAssetOverview } from '../services/api'

// Calculate asset age from installation date
function calculateAssetAge(installationDate) {
  if (!installationDate) return 'Not available'

  const datePart = String(installationDate).slice(0, 10)
  const parts = datePart.split('-').map(Number)

  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return 'Not available'
  }

  const [year, month, day] = parts
  const installation = new Date(year, month - 1, day)
  const today = new Date()

  if (
    installation.getFullYear() !== year ||
    installation.getMonth() !== month - 1 ||
    installation.getDate() !== day
  ) {
    return 'Not available'
  }

  if (installation > today) return 'Check date'

  let totalMonths =
    (today.getFullYear() - year) * 12 +
    (today.getMonth() - (month - 1))

  if (today.getDate() < day) {
    totalMonths--
  }

  const years = Math.floor(totalMonths / 12)
  const months = totalMonths % 12

  if (years === 0 && months === 0) return 'Less than 1 mo'
  if (months === 0) return `${years} yr`
  if (years === 0) return `${months} mo`

  return `${years} yr ${months} mo`
}

function Badge({ value }) {
  const normalized = value?.toLowerCase()

  const styles = {
    good: 'bg-emerald-50 text-emerald-700',
    fair: 'bg-amber-50 text-amber-700',
    poor: 'bg-red-50 text-red-700',
    high: 'bg-red-50 text-red-700',
    medium: 'bg-amber-50 text-amber-700',
    low: 'bg-emerald-50 text-emerald-700',
    planned: 'bg-blue-50 text-blue-700',
    completed: 'bg-emerald-50 text-emerald-700',
    cancelled: 'bg-slate-100 text-slate-600',
  }

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[normalized] || 'bg-slate-100 text-slate-600'
      }`}
    >
      {value || 'Unknown'}
    </span>
  )
}

function SectionHeading({ icon: Icon, title, count }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
          <Icon size={18} />
        </div>

        <h2 className="font-semibold text-slate-800">
          {title}
        </h2>
      </div>

      {count !== undefined && (
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {count} records
        </span>
      )}
    </div>
  )
}

function MetricCard({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
          <Icon size={21} />
        </div>

        <div>
          <p className="text-sm text-slate-500">{label}</p>

          <p className="mt-1 text-2xl font-bold text-slate-800">
            {value}
          </p>
        </div>
      </div>
    </div>
  )
}

function AssetDetails({ assetId, onBack }) {
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await getAssetOverview(assetId)
        setOverview(data)
      } catch (err) {
        console.error('Asset overview error:', err)

        setError(
          err.response?.data?.detail ||
          'Unable to load asset details. Check the backend connection.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchOverview()
  }, [assetId])

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-500">
        Loading asset details...
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <button
          onClick={onBack}
          className="mb-5 flex items-center gap-2 text-sm font-medium text-blue-100 hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Asset Inventory
        </button>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </div>
      </div>
    )
  }

  if (!overview?.asset) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        Asset information was not found.
      </div>
    )
  }

  const {
    asset,
    diagnostic_measurements = [],
    risk_assessments = [],
    maintenance_history = [],
    maintenance_plans = [],
    summary = {},
  } = overview

  const assetAge = calculateAssetAge(asset.installation_date)

  return (
    <div className="space-y-6">

      {/* Back button and heading */}
      <div>
        <button
          onClick={onBack}
          className="mb-4 flex items-center gap-2 text-sm font-medium text-blue-100 hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Asset Inventory
        </button>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-100">
              Asset Management / Asset Details
            </p>

            <h1 className="mt-1 text-2xl font-bold text-white">
              {asset.name}
            </h1>

            <p className="mt-1 text-sm text-blue-100">
              Asset Code: {asset.asset_code}
            </p>
          </div>

          <Badge value={asset.condition} />
        </div>
      </div>

      {/* Asset information */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2">
          <Database size={19} className="text-blue-600" />

          <h2 className="font-semibold text-slate-800">
            Asset Information
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Asset Code</p>
            <p className="mt-1 font-semibold text-slate-800">
              {asset.asset_code}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Asset Type</p>
            <p className="mt-1 font-semibold text-slate-800">
              {asset.asset_type}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Manufacturer</p>
            <p className="mt-1 font-semibold text-slate-800">
              {asset.manufacturer || 'Not specified'}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Model</p>
            <p className="mt-1 font-semibold text-slate-800">
              {asset.model || 'Not specified'}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Installation Date</p>
            <p className="mt-1 font-semibold text-slate-800">
              {asset.installation_date || 'Not specified'}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Asset Age</p>
            <p className="mt-1 font-semibold text-blue-700">
              {assetAge}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Calculated from installation date
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Substation ID</p>
            <p className="mt-1 font-semibold text-slate-800">
              {asset.substation_id}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Criticality</p>
            <div className="mt-1">
              <Badge value={asset.criticality} />
            </div>
          </div>

          <div>
            <p className="text-xs text-slate-500">Condition</p>
            <div className="mt-1">
              <Badge value={asset.condition} />
            </div>
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Asset Age"
          value={assetAge}
          icon={Clock}
        />

        <MetricCard
          label="Diagnostic Measurements"
          value={summary.total_diagnostic_measurements ?? diagnostic_measurements.length}
          icon={Activity}
        />

        <MetricCard
          label="Risk Assessments"
          value={summary.total_risk_assessments ?? risk_assessments.length}
          icon={ShieldAlert}
        />

        <MetricCard
          label="Maintenance Records"
          value={summary.total_maintenance_records ?? maintenance_history.length}
          icon={Wrench}
        />

        <MetricCard
          label="Maintenance Plans"
          value={summary.total_maintenance_plans ?? maintenance_plans.length}
          icon={ClipboardList}
        />
      </div>

      {/* Risk assessments */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <SectionHeading
          icon={ShieldAlert}
          title="Risk Assessments"
          count={risk_assessments.length}
        />

        {risk_assessments.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No risk assessments available for this asset.
          </p>
        ) : (
          <div className="space-y-4">
            {risk_assessments.map((risk) => (
              <div
                key={risk.id}
                className="rounded-xl border border-slate-200 p-5"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row">
                  <div>
                    <p className="text-xs text-slate-400">
                      Failure Mode #{risk.id}
                    </p>

                    <h3 className="mt-1 font-semibold text-slate-800">
                      {risk.failure_mode}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700">
                      Risk Index: {risk.risk_index}
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-xs text-slate-500">Likelihood</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {risk.likelihood_rating} - {risk.likelihood_label}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Consequence</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {risk.consequence_rating} - {risk.consequence_label}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Data Confidence</p>
                    <div className="mt-1">
                      <Badge value={risk.data_confidence} />
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Assessment Date</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {risk.assessment_date}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Likelihood Rationale
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {risk.likelihood_rationale || 'Not provided'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Consequence Rationale
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {risk.consequence_rationale || 'Not provided'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Evidence Summary
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {risk.evidence_summary || 'No evidence summary provided'}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        Evidence Reference
                      </p>
                      <p className="mt-1 break-all text-sm text-slate-600">
                        {risk.evidence_reference || 'Not provided'}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        Methodology
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {risk.methodology_reference || 'Not provided'}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400">
                    Assessed by: {risk.assessed_by || 'Not specified'}
                    {' · '}
                    Horizon: {risk.likelihood_horizon || 'Not specified'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <Info size={18} className="shrink-0" />
          <p>
            Risk index is an ordinal screening score calculated from
            likelihood and consequence ratings. It is not a statistical
            probability of failure. Demonstration records should be
            validated before operational use.
          </p>
        </div>
      </div>

      {/* Diagnostic measurements */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <SectionHeading
          icon={Activity}
          title="Diagnostic Measurements"
          count={diagnostic_measurements.length}
        />

        {diagnostic_measurements.length === 0 ? (
          <div className="rounded-lg bg-slate-50 p-8 text-center">
            <Activity size={28} className="mx-auto text-slate-300" />

            <p className="mt-3 font-medium text-slate-600">
              No diagnostic measurements recorded
            </p>

            <p className="mt-1 text-sm text-slate-400">
              Diagnostic test results for this asset will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Test Type</th>
                  <th className="px-4 py-3">Parameter</th>
                  <th className="px-4 py-3">Measured Value</th>
                  <th className="px-4 py-3">Test Date</th>
                  <th className="px-4 py-3">Confidence</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {diagnostic_measurements.map((measurement) => (
                  <tr key={measurement.id}>
                    <td className="px-4 py-3">
                      {measurement.test_type}
                    </td>
                    <td className="px-4 py-3">
                      {measurement.parameter}
                    </td>
                    <td className="px-4 py-3">
                      {measurement.measured_value} {measurement.unit}
                    </td>
                    <td className="px-4 py-3">
                      {measurement.test_date}
                    </td>
                    <td className="px-4 py-3">
                      <Badge value={measurement.data_confidence} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Maintenance history */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <SectionHeading
          icon={Wrench}
          title="Maintenance History"
          count={maintenance_history.length}
        />

        {maintenance_history.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No maintenance history available.
          </p>
        ) : (
          <div className="space-y-4">
            {maintenance_history.map((record) => (
              <div
                key={record.id}
                className="flex gap-4 rounded-lg border border-slate-100 p-4"
              >
                <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                  <CalendarDays size={20} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-800">
                      {record.activity_type}
                    </h3>

                    <span className="text-xs text-slate-400">
                      {record.maintenance_date}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-slate-600">
                    {record.description}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Failure reported: {record.failure_reported ? 'Yes' : 'No'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Maintenance plans */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <SectionHeading
          icon={ClipboardList}
          title="Maintenance Plans"
          count={maintenance_plans.length}
        />

        {maintenance_plans.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No maintenance plans available.
          </p>
        ) : (
          <div className="space-y-4">
            {maintenance_plans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-xl border border-slate-200 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-semibold text-slate-800">
                    {plan.recommended_action}
                  </h3>

                  <div className="flex gap-2">
                    <Badge value={plan.priority} />
                    <Badge value={plan.status} />
                  </div>
                </div>

                <p className="mt-3 text-sm text-slate-600">
                  {plan.reasoning}
                </p>

                <p className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                  <CalendarDays size={14} />
                  Planned date: {plan.planned_date || 'Not scheduled'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}

export default AssetDetails
