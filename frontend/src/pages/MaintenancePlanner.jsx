
import { useEffect, useMemo, useState } from 'react'

import {
  Wrench,
  Plus,
  Search,
  RefreshCw,
  X,
  Save,
  CalendarDays,
  ClipboardList,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react'

import {
  getAssets,
  getMaintenancePlans,
  createMaintenancePlan,
  updateMaintenancePlan,
} from '../services/api'

// Initial form values
const initialForm = {
  asset_id: '',
  recommended_action: '',
  priority: 'Medium',
  planned_date: '',
  status: 'Planned',
  reasoning: '',
}

// Status badge
function StatusBadge({ status }) {
  const styles = {
    Planned: 'bg-blue-100 text-blue-700',
    'In Progress': 'bg-yellow-100 text-yellow-700',
    Completed: 'bg-green-100 text-green-700',
    Cancelled: 'bg-slate-100 text-slate-600',
  }

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
        styles[status] || 'bg-slate-100 text-slate-600'
      }`}
    >
      {status || 'Unknown'}
    </span>
  )
}

// Priority badge
function PriorityBadge({ priority }) {
  const styles = {
    Critical: 'bg-red-100 text-red-700',
    High: 'bg-orange-100 text-orange-700',
    Medium: 'bg-yellow-100 text-yellow-700',
    Low: 'bg-green-100 text-green-700',
  }

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
        styles[priority] || 'bg-slate-100 text-slate-600'
      }`}
    >
      {priority || 'Unknown'}
    </span>
  )
}

function MetricCard({ title, value, icon: Icon, description }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex justify-between items-center">
        <p className="text-sm text-slate-500">{title}</p>
        <Icon size={20} className="text-blue-600" />
      </div>

      <p className="text-3xl font-bold text-slate-900 mt-3">
        {value}
      </p>

      <p className="text-xs text-slate-500 mt-2">
        {description}
      </p>
    </div>
  )
}

export default function MaintenancePlanner() {
  const [plans, setPlans] = useState([])
  const [assets, setAssets] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')

  const [showForm, setShowForm] = useState(false)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')

  const [formData, setFormData] = useState(initialForm)

  // Fetch assets and maintenance plans
  const fetchData = async () => {
    try {
      setLoading(true)
      setError('')

      const [planData, assetData] = await Promise.all([
        getMaintenancePlans(),
        getAssets(),
      ])

      setPlans(planData)
      setAssets(assetData)
    } catch (err) {
      console.error('Maintenance planner error:', err)

      setError(
        err.response?.data?.detail ||
        'Unable to load maintenance data. Check backend connection.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Get asset details for each plan
  const enrichedPlans = useMemo(() => {
    return plans.map((plan) => {
      const asset = assets.find(
        (item) => item.id === plan.asset_id
      )

      return {
        ...plan,
        asset_code: asset?.asset_code || `Asset ${plan.asset_id}`,
        asset_name: asset?.name || 'Unknown asset',
      }
    })
  }, [plans, assets])

  // Filter plans
  const filteredPlans = useMemo(() => {
    return enrichedPlans.filter((plan) => {
      const matchesSearch =
        plan.recommended_action?.toLowerCase().includes(search.toLowerCase()) ||
        plan.asset_code?.toLowerCase().includes(search.toLowerCase()) ||
        plan.asset_name?.toLowerCase().includes(search.toLowerCase())

      const matchesStatus =
        statusFilter === 'All' || plan.status === statusFilter

      const matchesPriority =
        priorityFilter === 'All' || plan.priority === priorityFilter

      return matchesSearch && matchesStatus && matchesPriority
    })
  }, [enrichedPlans, search, statusFilter, priorityFilter])

  // Calculate summary metrics
  const plannedCount = plans.filter(
    (plan) => plan.status === 'Planned'
  ).length

  const inProgressCount = plans.filter(
    (plan) => plan.status === 'In Progress'
  ).length

  const completedCount = plans.filter(
    (plan) => plan.status === 'Completed'
  ).length

  const highPriorityCount = plans.filter(
    (plan) => ['High', 'Critical'].includes(plan.priority) &&
      !['Completed', 'Cancelled'].includes(plan.status)
  ).length

  // Handle form input
  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Create maintenance plan
  const handleCreatePlan = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setFormError('')

      if (!formData.asset_id) {
        setFormError('Please select an asset.')
        return
      }

      const payload = {
        ...formData,
        asset_id: Number(formData.asset_id),
      }

      await createMaintenancePlan(payload)

      setFormData(initialForm)
      setShowForm(false)

      await fetchData()
    } catch (err) {
      console.error('Create maintenance plan error:', err)

      setFormError(
        err.response?.data?.detail ||
        'Unable to create maintenance plan.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Update maintenance plan status
  const handleStatusChange = async (planId, newStatus) => {
    try {
      setError('')

      await updateMaintenancePlan(planId, {
        status: newStatus,
      })

      await fetchData()
    } catch (err) {
      console.error('Update maintenance plan error:', err)

      setError(
        err.response?.data?.detail ||
        'Unable to update maintenance status.'
      )
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <RefreshCw className="animate-spin text-blue-600 mr-3" />
        <span className="text-sm text-slate-500">
          Loading maintenance plans...
        </span>
      </div>
    )
  }

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-blue-100">
            Operations Management
          </p>

          <h1 className="text-2xl font-bold text-white mt-1">
            Maintenance Planner
          </h1>

          <p className="text-sm text-blue-100 mt-1">
            Schedule, track and manage electrical asset maintenance activities.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchData}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={() => {
              setFormData(initialForm)
              setFormError('')
              setShowForm(true)
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
          >
            <Plus size={16} />
            Create Plan
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm">
          {error}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <MetricCard
          title="Total Plans"
          value={plans.length}
          description="All recorded maintenance plans"
          icon={ClipboardList}
        />

        <MetricCard
          title="Planned"
          value={plannedCount}
          description="Activities awaiting execution"
          icon={CalendarDays}
        />

        <MetricCard
          title="In Progress"
          value={inProgressCount}
          description="Currently active activities"
          icon={Clock}
        />

        <MetricCard
          title="High / Critical Priority"
          value={highPriorityCount}
          description="Open high-priority plans"
          icon={AlertTriangle}
        />

      </div>

      {/* Search and filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search asset or activity..."
              className="w-full border border-slate-200 rounded-lg pl-10 pr-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          >
            <option value="All">All statuses</option>
            <option value="Planned">Planned</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          >
            <option value="All">All priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

        </div>
      </div>

      {/* Maintenance plans table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">

        <div className="p-5 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">
            Maintenance Schedule
          </h2>

          <p className="text-xs text-slate-500 mt-1">
            {filteredPlans.length} matching plans
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[13px] text-left">

            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-3">Asset</th>
                <th className="px-5 py-3">Recommended Action</th>
                <th className="px-5 py-3">Priority</th>
                <th className="px-5 py-3">Planned Date</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Update Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {filteredPlans.map((plan) => (
                <tr key={plan.id} className="hover:bg-slate-50">

                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-800">
                      {plan.asset_code}
                    </p>

                    <p className="text-xs text-slate-500 mt-1">
                      {plan.asset_name}
                    </p>
                  </td>

                  <td className="px-5 py-4 max-w-xs">
                    <p className="font-medium text-slate-800">
                      {plan.recommended_action}
                    </p>

                    {plan.reasoning && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {plan.reasoning}
                      </p>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <PriorityBadge priority={plan.priority} />
                  </td>

                  <td className="px-5 py-4 text-slate-600 whitespace-nowrap">
                    {plan.planned_date || 'Not scheduled'}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={plan.status} />
                  </td>

                  <td className="px-5 py-4">
                    <select
                      value={plan.status}
                      onChange={(e) =>
                        handleStatusChange(plan.id, e.target.value)
                      }
                      className="border border-slate-200 rounded-lg px-2 py-2 text-xs"
                    >
                      <option value="Planned">Planned</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </td>

                </tr>
              ))}

              {filteredPlans.length === 0 && (
                <tr>
                  <td
                    colSpan="6"
                    className="text-center py-12 text-slate-500"
                  >
                    No maintenance plans match your filters.
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>
      </div>

      {/* Create plan modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">

          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto">

            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Create Maintenance Plan
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Record a new maintenance activity.
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreatePlan} className="p-5 space-y-4">

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Select Asset *
                </label>

                <select
                  name="asset_id"
                  value={formData.asset_id}
                  onChange={handleChange}
                  required
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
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
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Recommended Action *
                </label>

                <textarea
                  name="recommended_action"
                  value={formData.recommended_action}
                  onChange={handleChange}
                  required
                  rows={3}
                  placeholder="Describe the maintenance activity..."
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Priority
                  </label>

                  <select
                    name="priority"
                    value={formData.priority}
                    onChange={handleChange}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Planned Date *
                  </label>

                  <input
                    type="date"
                    name="planned_date"
                    value={formData.planned_date}
                    onChange={handleChange}
                    required
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                  />
                </div>

              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Status
                </label>

                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                >
                  <option value="Planned">Planned</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Reasoning
                </label>

                <textarea
                  name="reasoning"
                  value={formData.reasoning}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Explain why this maintenance activity is recommended..."
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2.5 border border-slate-200 rounded-lg text-sm font-semibold"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? 'Saving...' : 'Save Plan'}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  )
}
