
import { Fragment, useEffect, useMemo, useState } from 'react'

import {
  ShieldAlert,
  RefreshCw,
  Search,
  AlertTriangle,
  Database,
  Info,
  X,
  Activity,
  ShieldCheck,
  Leaf,
  Network,
  Wallet,
} from 'lucide-react'

import {
  getAssets,
  getRiskPriorities,
} from '../services/api'


// ==========================================
// RISK CLASSIFICATION
// ==========================================

// These are illustrative GridCare screening bands.
// They are configurable and are not universal
// thresholds prescribed by an industry standard.

const riskLevel = (score) => {
  if (score >= 17) return 'Critical'
  if (score >= 10) return 'High'
  if (score >= 5) return 'Moderate'
  return 'Low'
}


const getRiskLevel = (risk) => {
  const validLevels = [
    'Low',
    'Moderate',
    'High',
    'Critical',
  ]

  if (validLevels.includes(risk.risk_level)) {
    return risk.risk_level
  }

  return riskLevel(risk.risk_index || 0)
}


const riskStyle = (level) => {
  const styles = {
    Critical: 'bg-red-100 text-red-800 border-red-200',
    High: 'bg-orange-100 text-orange-800 border-orange-200',
    Moderate: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    Low: 'bg-green-100 text-green-800 border-green-200',
  }

  return styles[level] || 'bg-slate-100 text-slate-700'
}


function RiskBadge({ score, level }) {
  const finalLevel = level || riskLevel(score)

  return (
    <span
      className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${riskStyle(finalLevel)}`}
    >
      {finalLevel}
    </span>
  )
}


// ==========================================
// CONSEQUENCE DIMENSION CONFIGURATION
// ==========================================

const consequenceDimensions = [
  {
    key: 'safety',
    title: 'Safety',
    field: 'safety_consequence',
    rationale: 'safety_rationale',
    icon: ShieldCheck,
    description: 'Potential impact on people and personnel.',
  },
  {
    key: 'environmental',
    title: 'Environmental',
    field: 'environmental_consequence',
    rationale: 'environmental_rationale',
    icon: Leaf,
    description: 'Potential environmental consequences.',
  },
  {
    key: 'network',
    title: 'Network',
    field: 'network_consequence',
    rationale: 'network_rationale',
    icon: Network,
    description: 'Potential impact on network reliability and supply.',
  },
  {
    key: 'financial',
    title: 'Financial',
    field: 'financial_consequence',
    rationale: 'financial_rationale',
    icon: Wallet,
    description: 'Potential financial impact.',
  },
]


// ==========================================
// MAIN COMPONENT
// ==========================================

export default function RiskPrioritization() {

  const [assets, setAssets] = useState([])
  const [risks, setRisks] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState('All')
  const [confidenceFilter, setConfidenceFilter] = useState('All')

  const [selectedRisk, setSelectedRisk] = useState(null)


  // ========================================
  // FETCH DATA
  // ========================================

  const fetchData = async () => {
    try {
      setLoading(true)
      setError('')

      const [assetData, riskData] = await Promise.all([
        getAssets(),
        getRiskPriorities(),
      ])

      setAssets(assetData)
      setRisks(riskData)

    } catch (err) {
      console.error(err)

      setError(
        err.response?.data?.detail ||
        'Unable to load risk prioritization data.'
      )

    } finally {
      setLoading(false)
    }
  }


  useEffect(() => {
    fetchData()
  }, [])


  // ========================================
  // ENRICH RISK DATA WITH ASSET INFORMATION
  // ========================================

  const enrichedRisks = useMemo(() => {

    return risks.map((risk) => {

      const asset = assets.find(
        (item) => item.id === risk.asset_id
      )

      return {
        ...risk,

        assetCode: asset?.asset_code || `Asset ${risk.asset_id}`,

        assetName: asset?.name || 'Unknown asset',

        level: getRiskLevel(risk),
      }

    }).sort(
      (a, b) => b.risk_index - a.risk_index
    )

  }, [risks, assets])


  // ========================================
  // FILTER RISK RECORDS
  // ========================================

  const filteredRisks = useMemo(() => {

    return enrichedRisks.filter((risk) => {

      const text = search.toLowerCase()

      const matchesSearch =
        !search ||
        risk.assetCode.toLowerCase().includes(text) ||
        risk.assetName.toLowerCase().includes(text) ||
        (risk.failure_mode || '').toLowerCase().includes(text)

      const matchesLevel =
        levelFilter === 'All' ||
        risk.level === levelFilter

      const matchesConfidence =
        confidenceFilter === 'All' ||
        risk.data_confidence === confidenceFilter

      return (
        matchesSearch &&
        matchesLevel &&
        matchesConfidence
      )

    })

  }, [
    enrichedRisks,
    search,
    levelFilter,
    confidenceFilter,
  ])


  // ========================================
  // SUMMARY METRICS
  // ========================================

  const counts = useMemo(() => ({

    total: risks.length,

    critical: enrichedRisks.filter(
      (r) => r.level === 'Critical'
    ).length,

    high: enrichedRisks.filter(
      (r) => r.level === 'High'
    ).length,

    lowConfidence: risks.filter(
      (r) => r.data_confidence === 'Low'
    ).length,

  }), [risks, enrichedRisks])


  // ========================================
  // RISK MATRIX
  // ========================================

  const matrix = useMemo(() => {

    const cells = {}

    risks.forEach((risk) => {

      const key = `${risk.likelihood_rating}-${risk.consequence_rating}`

      cells[key] = (cells[key] || 0) + 1

    })

    return cells

  }, [risks])


  // ========================================
  // LOADING STATE
  // ========================================

  if (loading) {

    return (
      <div className="flex items-center justify-center py-24">

        <RefreshCw className="animate-spin text-blue-600 mr-3" />

        <span className="text-sm text-slate-500">
          Loading risk assessments...
        </span>

      </div>
    )

  }


  // ========================================
  // MAIN PAGE
  // ========================================

  return (

    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

        <div>

          <p className="text-sm font-medium text-blue-100">
            Engineering Assessment
          </p>

          <h1 className="text-2xl font-bold text-white mt-1">
            Risk Prioritization
          </h1>

          <p className="text-sm text-blue-100 mt-1">
            Evaluate failure modes, consequence dimensions and
            engineering priorities.
          </p>

        </div>

        <button
          onClick={fetchData}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>

      </div>


      {/* ERROR MESSAGE */}

      {error && (

        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm">
          {error}
        </div>

      )}


      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <Metric
          title="Total Risk Assessments"
          value={counts.total}
          icon={<Database size={20} />}
        />

        <Metric
          title="Critical Risk Assessments"
          value={counts.critical}
          icon={<ShieldAlert size={20} />}
        />

        <Metric
          title="High Risk Assessments"
          value={counts.high}
          icon={<AlertTriangle size={20} />}
        />

        <Metric
          title="Low Confidence Assessments"
          value={counts.lowConfidence}
          icon={<Info size={20} />}
        />

      </div>


      {/* RISK MATRIX */}

      <div className="bg-white border border-slate-200 rounded-xl p-5">

        <h2 className="text-lg font-bold text-slate-900">
          Risk Assessment Matrix
        </h2>

        <p className="text-sm text-slate-500 mt-1 mb-5">
          Distribution of recorded assessments by likelihood
          and overall consequence.
        </p>

        <div className="overflow-x-auto">

          <div className="min-w-[480px]">

            <div className="grid grid-cols-6 gap-1">

              <div className="flex items-center justify-center text-xs font-semibold text-slate-500">
                L \ C
              </div>

              {[1, 2, 3, 4, 5].map((n) => (

                <div
                  key={n}
                  className="text-center text-xs font-semibold text-slate-500 py-2"
                >
                  {n}
                </div>

              ))}


              {[5, 4, 3, 2, 1].map((likelihood) => (

                <Fragment key={likelihood}>

                  <div className="flex items-center justify-center text-xs font-semibold text-slate-500">
                    {likelihood}
                  </div>

                  {[1, 2, 3, 4, 5].map((consequence) => {

                    const score = likelihood * consequence

                    const level = riskLevel(score)

                    const count =
                      matrix[`${likelihood}-${consequence}`] || 0

                    const cellColor = {

                      Critical: 'bg-red-200',
                      High: 'bg-orange-200',
                      Moderate: 'bg-yellow-200',
                      Low: 'bg-green-200',

                    }[level]

                    return (

                      <div
                        key={`${likelihood}-${consequence}`}
                        title={`Likelihood ${likelihood}, Consequence ${consequence}, Screening index ${score}, Recorded assessments ${count}`}
                        className={`${cellColor} rounded-lg h-12 flex items-center justify-center relative`}
                      >

                        <span className="text-xs font-semibold text-slate-800">
                          {score}
                        </span>

                        {count > 0 && (

                          <span className="absolute top-1 right-1 text-[9px] font-bold bg-white rounded-full px-1">
                            {count}
                          </span>

                        )}

                      </div>

                    )

                  })}

                </Fragment>

              ))}

            </div>

            <div className="text-center text-xs text-slate-500 mt-3">
              Consequence rating →
            </div>

          </div>

        </div>


        {/* MATRIX LEGEND */}

        <div className="flex flex-wrap gap-3 mt-5">

          {['Low', 'Moderate', 'High', 'Critical'].map((level) => (

            <div
              key={level}
              className="flex items-center gap-2 text-xs text-slate-600"
            >

              <span
                className={`w-3 h-3 rounded ${{
                  Low: 'bg-green-200',
                  Moderate: 'bg-yellow-200',
                  High: 'bg-orange-200',
                  Critical: 'bg-red-200',
                }[level]}`}
              />

              {level}

            </div>

          ))}

        </div>

        <p className="text-xs text-slate-500 mt-4">
          Risk index = Likelihood × Overall consequence.
          Risk classification bands are illustrative GridCare
          screening categories and should be configured to
          the asset owner's approved risk criteria.
        </p>

      </div>


      {/* CONSEQUENCE DIMENSION EXPLANATION */}

      <div className="bg-white border border-slate-200 rounded-xl p-5">

        <div className="flex items-center gap-2 mb-2">

          <Activity size={19} className="text-blue-600" />

          <h2 className="text-lg font-bold text-slate-900">
            Multi-Dimensional Consequence Assessment
          </h2>

        </div>

        <p className="text-sm text-slate-500 mb-5">
          Consequence is evaluated across four independent
          impact dimensions. GridCare uses the highest
          applicable dimension as its proposed conservative
          screening rule.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">

          {consequenceDimensions.map((dimension) => {

            const Icon = dimension.icon

            return (

              <div
                key={dimension.key}
                className="border border-slate-200 rounded-lg p-4"
              >

                <div className="flex items-center gap-2 mb-2">

                  <Icon size={18} className="text-blue-600" />

                  <h3 className="font-semibold text-slate-800 text-sm">
                    {dimension.title}
                  </h3>

                </div>

                <p className="text-xs text-slate-500">
                  {dimension.description}
                </p>

              </div>

            )

          })}

        </div>

      </div>


      {/* PRIORITIZED RISK REGISTER */}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">

        <div className="p-5 border-b border-slate-100">

          <h2 className="text-lg font-bold text-slate-900">
            Prioritized Risk Register
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Assessments ordered by their ordinal screening index.
          </p>

        </div>


        {/* SEARCH AND FILTERS */}

        <div className="p-5 flex flex-col md:flex-row gap-3">

          <div className="relative flex-1">

            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search asset or failure mode..."
              className="w-full border border-slate-200 rounded-lg pl-10 pr-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />

          </div>


          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          >

            <option value="All">All Risk Levels</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Moderate">Moderate</option>
            <option value="Low">Low</option>

          </select>


          <select
            value={confidenceFilter}
            onChange={(e) => setConfidenceFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          >

            <option value="All">All Confidence Levels</option>
            <option value="High">High Confidence</option>
            <option value="Medium">Medium Confidence</option>
            <option value="Low">Low Confidence</option>

          </select>

        </div>


        {/* RISK TABLE */}

        <div className="overflow-x-auto">

          <table className="w-full text-[13px] text-left">

            <thead className="bg-slate-50 text-slate-500">

              <tr>

                <th className="px-5 py-3">Asset</th>

                <th className="px-5 py-3">Failure Mode</th>

                <th className="px-5 py-3">Likelihood</th>

                <th className="px-5 py-3">Overall Consequence</th>

                <th className="px-5 py-3">Index</th>

                <th className="px-5 py-3">Risk Level</th>

                <th className="px-5 py-3">Confidence</th>

                <th className="px-5 py-3">Details</th>

              </tr>

            </thead>


            <tbody className="divide-y divide-slate-100">

              {filteredRisks.map((risk) => (

                <tr
                  key={risk.id}
                  className="hover:bg-slate-50"
                >

                  <td className="px-5 py-4">

                    <p className="font-semibold text-slate-800">
                      {risk.assetCode}
                    </p>

                    <p className="text-xs text-slate-500">
                      {risk.assetName}
                    </p>

                  </td>


                  <td className="px-5 py-4 font-medium text-slate-800">
                    {risk.failure_mode}
                  </td>


                  <td className="px-5 py-4">
                    {risk.likelihood_rating} - {risk.likelihood_label}
                  </td>


                  <td className="px-5 py-4">

                    <span className="font-semibold">
                      {risk.consequence_rating}/5
                    </span>

                    <p className="text-xs text-slate-500">
                      {risk.consequence_label}
                    </p>

                  </td>


                  <td className="px-5 py-4 font-bold">
                    {risk.risk_index}/25
                  </td>


                  <td className="px-5 py-4">

                    <RiskBadge
                      score={risk.risk_index}
                      level={risk.level}
                    />

                  </td>


                  <td className="px-5 py-4">

                    <span className="text-xs font-semibold text-slate-600">
                      {risk.data_confidence || 'Unknown'}
                    </span>

                  </td>


                  <td className="px-5 py-4">

                    <button
                      onClick={() => setSelectedRisk(risk)}
                      className="text-blue-600 font-semibold hover:underline"
                    >
                      View details
                    </button>

                  </td>

                </tr>

              ))}


              {filteredRisks.length === 0 && (

                <tr>

                  <td
                    colSpan="8"
                    className="text-center py-12 text-slate-500"
                  >
                    No matching risk assessments found.
                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>


        <div className="px-5 py-3 border-t border-slate-100 text-xs text-slate-500">

          Showing {filteredRisks.length} of {risks.length} assessments

        </div>

      </div>


      {/* RISK DETAILS MODAL */}

      {selectedRisk && (

        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setSelectedRisk(null)}
        >

          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >

            {/* MODAL HEADER */}

            <div className="p-5 border-b border-slate-100 flex justify-between items-center">

              <div>

                <h2 className="font-bold text-lg text-slate-900">
                  Risk Assessment Details
                </h2>

                <p className="text-sm text-slate-500">
                  {selectedRisk.assetCode} · {selectedRisk.failure_mode}
                </p>

              </div>

              <button
                onClick={() => setSelectedRisk(null)}
                className="text-slate-500 hover:text-slate-900"
                aria-label="Close risk details"
              >
                <X size={20} />
              </button>

            </div>


            <div className="p-5 space-y-6">

              {/* GENERAL RISK INFORMATION */}

              <div>

                <h3 className="font-semibold text-slate-900 mb-3">
                  Risk Summary
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">

                  <Detail
                    label="Risk Index"
                    value={`${selectedRisk.risk_index}/25`}
                  />

                  <Detail
                    label="Risk Level"
                    value={selectedRisk.level}
                  />

                  <Detail
                    label="Confidence"
                    value={selectedRisk.data_confidence}
                  />

                  <Detail
                    label="Likelihood"
                    value={`${selectedRisk.likelihood_rating} - ${selectedRisk.likelihood_label}`}
                  />

                  <Detail
                    label="Overall Consequence"
                    value={`${selectedRisk.consequence_rating} - ${selectedRisk.consequence_label}`}
                  />

                  <Detail
                    label="Assessment Date"
                    value={selectedRisk.assessment_date}
                  />

                </div>

              </div>


              {/* FOUR CONSEQUENCE DIMENSIONS */}

              <div>

                <h3 className="font-semibold text-slate-900 mb-1">
                  Consequence Breakdown
                </h3>

                <p className="text-xs text-slate-500 mb-4">
                  Individual impact ratings recorded by the assessor.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                  {consequenceDimensions.map((dimension) => {

                    const Icon = dimension.icon

                    const rating = selectedRisk[dimension.field]

                    const rationale = selectedRisk[dimension.rationale]

                    return (

                      <div
                        key={dimension.key}
                        className="border border-slate-200 rounded-lg p-4"
                      >

                        <div className="flex items-center justify-between">

                          <div className="flex items-center gap-2">

                            <Icon size={17} className="text-blue-600" />

                            <h4 className="font-semibold text-sm text-slate-800">
                              {dimension.title}
                            </h4>

                          </div>

                          <span className="text-sm font-bold text-slate-900">
                            {rating == null ? 'Not recorded' : `${rating}/5`}
                          </span>

                        </div>

                        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                          {rationale || 'No dimension-specific rationale recorded.'}
                        </p>

                      </div>

                    )

                  })}

                </div>


                <div className="mt-3 bg-blue-50 border border-blue-100 rounded-lg p-4">

                  <p className="text-sm font-semibold text-blue-900">
                    Overall consequence calculation
                  </p>

                  <p className="text-sm text-blue-800 mt-1">
                    {selectedRisk.consequence_rationale || 'Overall consequence rationale not recorded.'}
                  </p>

                </div>

              </div>


              {/* LIKELIHOOD RATIONALE */}

              <Section title="Likelihood Rationale">
                {selectedRisk.likelihood_rationale}
              </Section>


              {/* EVIDENCE */}

              <Section title="Evidence Summary">
                {selectedRisk.evidence_summary}
              </Section>

              <Section title="Evidence Reference">
                {selectedRisk.evidence_reference}
              </Section>


              {/* METHODOLOGY */}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <Section title="Methodology Reference">
                  {selectedRisk.methodology_reference}
                </Section>

                <Section title="Assessment Horizon">
                  {selectedRisk.likelihood_horizon}
                </Section>

                <Section title="Assessed By">
                  {selectedRisk.assessed_by}
                </Section>

              </div>


              {/* BACKEND INTERPRETATION IF AVAILABLE */}

              {selectedRisk.risk_interpretation && (

                <Section title="Risk Interpretation">
                  {selectedRisk.risk_interpretation}
                </Section>

              )}


              {/* INTERPRETATION NOTE */}

              <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">

                <p className="text-sm font-semibold text-blue-900">
                  Important interpretation note
                </p>

                <p className="text-sm text-blue-800 mt-1">

                  The 1–25 value is an ordinal screening index
                  calculated from likelihood and consequence
                  ratings. It is not a statistical failure
                  probability. The overall consequence uses
                  GridCare's proposed highest-dimension rule.
                  Review evidence, confidence and approved
                  utility criteria before making maintenance
                  or replacement decisions.

                </p>

              </div>

            </div>

          </div>

        </div>

      )}

    </div>

  )

}


// ==========================================
// REUSABLE COMPONENTS
// ==========================================

function Metric({ title, value, icon }) {

  return (

    <div className="bg-white border border-slate-200 rounded-xl p-5">

      <div className="flex items-center justify-between">

        <p className="text-sm text-slate-500">
          {title}
        </p>

        <span className="text-blue-600">
          {icon}
        </span>

      </div>

      <p className="text-3xl font-bold text-slate-900 mt-3">
        {value}
      </p>

    </div>

  )

}


function Detail({ label, value }) {

  return (

    <div className="bg-slate-50 rounded-lg p-3">

      <p className="text-xs text-slate-500">
        {label}
      </p>

      <p className="text-sm font-semibold text-slate-800 mt-1">
        {value || 'Not recorded'}
      </p>

    </div>

  )

}


function Section({ title, children }) {

  return (

    <div>

      <h3 className="text-sm font-semibold text-slate-800 mb-1">
        {title}
      </h3>

      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
        {children || 'Not recorded'}
      </p>

    </div>

  )

}
