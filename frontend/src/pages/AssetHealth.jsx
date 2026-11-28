
import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  RefreshCw,
  Search,
  Database,
  ShieldAlert,
  Info,
} from 'lucide-react'

import {
  getAssets,
  getDiagnosticMeasurements,
  getRiskPriorities,
} from '../services/api'

import AssetDetails from './AssetDetails'

const conditionStyles = {
  Good: 'bg-emerald-50 text-emerald-700',
  Fair: 'bg-amber-50 text-amber-700',
  Poor: 'bg-red-50 text-red-700',
  Critical: 'bg-red-100 text-red-800',
  Unknown: 'bg-slate-100 text-slate-600',
}

function ConditionBadge({ condition }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
      conditionStyles[condition] || conditionStyles.Unknown
    }`}>
      {condition || 'Unknown'}
    </span>
  )
}

export default function AssetHealth() {
  const [assets, setAssets] = useState([])
  const [measurements, setMeasurements] = useState([])
  const [risks, setRisks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [conditionFilter, setConditionFilter] = useState('All')
  const [selectedAssetId, setSelectedAssetId] = useState(null)

  const fetchData = async () => {
    try {
      setLoading(true)
      setError('')

      const [assetData, measurementData, riskData] = await Promise.all([
        getAssets(),
        getDiagnosticMeasurements(),
        getRiskPriorities(),
      ])

      setAssets(assetData)
      setMeasurements(measurementData)
      setRisks(riskData)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load asset health information.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const query = search.toLowerCase()

      const matchesSearch =
        asset.asset_code?.toLowerCase().includes(query) ||
        asset.name?.toLowerCase().includes(query) ||
        asset.asset_type?.toLowerCase().includes(query)

      const matchesCondition =
        conditionFilter === 'All' ||
        (asset.condition || 'Unknown') === conditionFilter

      return matchesSearch && matchesCondition
    })
  }, [assets, search, conditionFilter])

  const conditionCounts = useMemo(() => {
    const counts = {
      Good: 0,
      Fair: 0,
      Poor: 0,
      Critical: 0,
      Unknown: 0,
    }

    assets.forEach((asset) => {
      const condition = asset.condition || 'Unknown'

      if (Object.prototype.hasOwnProperty.call(counts, condition)) {
        counts[condition] += 1
      } else {
        counts.Unknown += 1
      }
    })

    return counts
  }, [assets])

  const latestMeasurements = useMemo(() => {
    const latestByAsset = new Map()

    measurements.forEach((measurement) => {
      const existing = latestByAsset.get(measurement.asset_id)

      if (
        !existing ||
        new Date(measurement.test_date) > new Date(existing.test_date)
      ) {
        latestByAsset.set(measurement.asset_id, measurement)
      }
    })

    return latestByAsset
  }, [measurements])

  const riskByAsset = useMemo(() => {
    const result = new Map()

    risks.forEach((risk) => {
      const existing = result.get(risk.asset_id)

      if (!existing || risk.risk_index > existing.risk_index) {
        result.set(risk.asset_id, risk)
      }
    })

    return result
  }, [risks])

  if (selectedAssetId !== null) {
    return (
      <AssetDetails
        assetId={selectedAssetId}
        onBack={() => setSelectedAssetId(null)}
      />
    )
  }

  const totalAssets = assets.length

  const attentionAssets = assets.filter(
    (asset) => ['Poor', 'Critical'].includes(asset.condition)
  ).length

  const assessedAssets = new Set(
    risks.map((risk) => risk.asset_id)
  ).size

  return (
    <div className="space-y-6">

      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-100">
            Equipment Monitoring
          </p>

          <h1 className="mt-1 text-2xl font-bold text-white">
            Asset Health
          </h1>

          <p className="mt-1 text-sm text-blue-100">
            Monitor equipment condition, diagnostic records and risk assessments.
          </p>
        </div>

        <button
          onClick={fetchData}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <Database className="text-blue-600" size={22} />

          <p className="mt-3 text-sm text-slate-500">
            Total Assets
          </p>

          <p className="mt-1 text-3xl font-bold text-slate-800">
            {totalAssets}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <AlertTriangle className="text-red-600" size={22} />

          <p className="mt-3 text-sm text-slate-500">
            Poor / Critical Condition
          </p>

          <p className="mt-1 text-3xl font-bold text-slate-800">
            {attentionAssets}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <ShieldAlert className="text-amber-600" size={22} />

          <p className="mt-3 text-sm text-slate-500">
            Assets with Risk Assessments
          </p>

          <p className="mt-1 text-3xl font-bold text-slate-800">
            {assessedAssets}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <Activity className="text-emerald-600" size={22} />

          <p className="mt-3 text-sm text-slate-500">
            Diagnostic Records
          </p>

          <p className="mt-1 text-3xl font-bold text-slate-800">
            {measurements.length}
          </p>
        </div>

      </div>

      {/* Condition Distribution */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">

        <div className="mb-4 flex items-center gap-2">
          <Activity className="text-blue-600" size={19} />

          <h2 className="font-semibold text-slate-800">
            Condition Distribution
          </h2>
        </div>

        <div className="space-y-4">
          {Object.entries(conditionCounts).map(([condition, count]) => {
            const percentage = totalAssets
              ? (count / totalAssets) * 100
              : 0

            return (
              <div key={condition}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-slate-600">
                    {condition}
                  </span>

                  <span className="font-medium text-slate-800">
                    {count} ({percentage.toFixed(1)}%)
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>

      </div>

      {/* Asset Health Register */}
      <div className="rounded-xl border border-slate-200 bg-white">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">

          <div>
            <h2 className="font-semibold text-slate-800">
              Asset Health Register
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {filteredAssets.length} matching assets
            </p>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-wrap items-center gap-2">

            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search assets..."
                className="w-52 rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
            >
              <option value="All">All Conditions</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
              <option value="Poor">Poor</option>
              <option value="Critical">Critical</option>
              <option value="Unknown">Unknown</option>
            </select>

          </div>
        </div>

        {/* Loading / Empty / Table */}
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading asset health...
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No matching assets found.
          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Asset</th>
                  <th className="px-5 py-4">Condition</th>
                  <th className="px-5 py-4">Criticality</th>
                  <th className="px-5 py-4">Latest Diagnostic</th>
                  <th className="px-5 py-4">Highest Risk Index</th>
                  <th className="px-5 py-4">Details</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredAssets.map((asset) => {
                  const measurement = latestMeasurements.get(asset.id)
                  const risk = riskByAsset.get(asset.id)

                  return (
                    <tr key={asset.id} className="hover:bg-slate-50">

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {asset.asset_code}
                        </p>

                        <p className="text-xs text-slate-500">
                          {asset.name}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <ConditionBadge condition={asset.condition} />
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {asset.criticality || 'Not recorded'}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {measurement ? (
                          <div>
                            <p className="font-medium">
                              {measurement.parameter}: {measurement.measured_value} {measurement.unit}
                            </p>

                            <p className="text-xs text-slate-400">
                              {measurement.test_date} · {measurement.test_type}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400">
                            No diagnostic records
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {risk ? (
                          <div>
                            <p className="font-semibold text-slate-800">
                              {risk.risk_index} / 25
                            </p>

                            <p className="text-xs text-slate-500">
                              {risk.data_confidence || 'Not specified'} confidence
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400">
                            Not assessed
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() => setSelectedAssetId(asset.id)}
                          className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                        >
                          View Details
                        </button>
                      </td>

                    </tr>
                  )
                })}
              </tbody>

            </table>
          </div>
        )}
      </div>

      {/* Information Note */}
      <div className="flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
        <Info size={18} className="mt-0.5 shrink-0" />

        <p>
          Diagnostic measurements and risk assessments are displayed as recorded.
          A measurement alone does not establish a failure or automatically
          change an asset's risk rating. Risk index values are screening indices,
          not failure probabilities.
        </p>
      </div>

    </div>
  )
}
