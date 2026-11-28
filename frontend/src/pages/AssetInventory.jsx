
import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Plus,
  Database,
  RefreshCw,
  Eye,
  X,
  Save,
} from 'lucide-react'

import { getAssets, createAsset } from '../services/api'
import AssetDetails from './AssetDetails'

// Calculate asset age using its installation date
function calculateAssetAge(installationDate) {
  if (!installationDate) return 'Not available'

  // Handle date-only values such as 2016-06-12
  const datePart = String(installationDate).slice(0, 10)
  const parts = datePart.split('-').map(Number)

  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return 'Not available'
  }

  const [year, month, day] = parts

  const installation = new Date(year, month - 1, day)
  const today = new Date()

  // Validate the date
  if (
    installation.getFullYear() !== year ||
    installation.getMonth() !== month - 1 ||
    installation.getDate() !== day
  ) {
    return 'Not available'
  }

  if (installation > today) {
    return 'Check date'
  }

  let totalMonths =
    (today.getFullYear() - year) * 12 +
    (today.getMonth() - (month - 1))

  if (today.getDate() < day) {
    totalMonths--
  }

  const years = Math.floor(totalMonths / 12)
  const months = totalMonths % 12

  if (years === 0 && months === 0) {
    return 'Less than 1 mo'
  }

  if (months === 0) {
    return `${years} yr`
  }

  if (years === 0) {
    return `${months} mo`
  }

  return `${years} yr ${months} mo`
}

// Status badge component
function StatusBadge({ value }) {
  const normalized = value?.toLowerCase()

  const styles = {
    good: 'bg-emerald-50 text-emerald-700',
    healthy: 'bg-emerald-50 text-emerald-700',
    fair: 'bg-amber-50 text-amber-700',
    poor: 'bg-red-50 text-red-700',
    high: 'bg-red-50 text-red-700',
    medium: 'bg-amber-50 text-amber-700',
    low: 'bg-emerald-50 text-emerald-700',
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

function AssetInventory() {
  // Asset data
  const [assets, setAssets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Search and filter states
  const [search, setSearch] = useState('')
  const [conditionFilter, setConditionFilter] = useState('All')
  const [criticalityFilter, setCriticalityFilter] = useState('All')

  // Add Asset form states
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Selected asset for details page
  const [selectedAssetId, setSelectedAssetId] = useState(null)

  // Initial form values
  const initialForm = {
    asset_code: '',
    name: '',
    asset_type: 'Transformer',
    manufacturer: '',
    model: '',
    installation_date: '',
    condition: 'Unknown',
    criticality: 'Medium',
    substation_id: '',
  }

  const [formData, setFormData] = useState(initialForm)

  // Fetch assets from backend
  const fetchAssets = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getAssets()
      setAssets(data)
    } catch (err) {
      console.error('Asset loading error:', err)

      setError(
        err.response?.data?.detail ||
        'Unable to load assets. Check the backend connection.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Fetch assets when component loads
  useEffect(() => {
    fetchAssets()
  }, [])

  // Handle form input changes
  const handleFormChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Create a new asset
  const handleCreateAsset = async (event) => {
    event.preventDefault()

    setSaving(true)
    setFormError('')

    try {
      const payload = {
        ...formData,
        substation_id: Number(formData.substation_id),
      }

      await createAsset(payload)

      // Reset form
      setFormData(initialForm)
      setShowForm(false)

      // Refresh asset list
      await fetchAssets()
    } catch (err) {
      console.error('Asset creation error:', err)

      const detail = err.response?.data?.detail

      setFormError(
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map((item) => item.msg).join(', ')
            : 'Unable to create asset. Please check the entered details.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Search and filter assets
  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        asset.asset_code?.toLowerCase().includes(searchText) ||
        asset.name?.toLowerCase().includes(searchText) ||
        asset.manufacturer?.toLowerCase().includes(searchText) ||
        asset.asset_type?.toLowerCase().includes(searchText)

      const matchesCondition =
        conditionFilter === 'All' ||
        asset.condition?.toLowerCase() === conditionFilter.toLowerCase()

      const matchesCriticality =
        criticalityFilter === 'All' ||
        asset.criticality?.toLowerCase() === criticalityFilter.toLowerCase()

      return matchesSearch && matchesCondition && matchesCriticality
    })
  }, [assets, search, conditionFilter, criticalityFilter])

  // Show selected asset details instead of inventory table
  if (selectedAssetId !== null) {
    return (
      <AssetDetails
        assetId={selectedAssetId}
        onBack={() => setSelectedAssetId(null)}
      />
    )
  }

  return (
    <div>
      {/* Page heading */}
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-blue-100">
            Equipment Management
          </p>

          <h1 className="mt-1 text-2xl font-bold text-white">
            Asset Inventory
          </h1>

          <p className="mt-1 text-sm text-blue-100">
            View and manage registered electrical equipment.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError('')
            setShowForm(true)
          }}
          className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Asset
        </button>
      </div>

      {/* Asset count cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
              <Database size={22} />
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Total registered assets
              </p>

              <h2 className="text-2xl font-bold text-slate-800">
                {loading ? '...' : assets.length}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-3 text-emerald-600">
              <Database size={22} />
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Matching search results
              </p>

              <h2 className="text-2xl font-bold text-slate-800">
                {loading ? '...' : filteredAssets.length}
              </h2>
            </div>
          </div>
        </div>
      </div>

      {/* Search and filters */}
      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row">
        <div className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3">
          <Search size={18} className="text-slate-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by asset code, name, type or manufacturer..."
            className="w-full py-2.5 text-sm outline-none"
          />
        </div>

        <select
          value={conditionFilter}
          onChange={(event) => setConditionFilter(event.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none"
        >
          <option value="All">All Conditions</option>
          <option value="Good">Good</option>
          <option value="Fair">Fair</option>
          <option value="Poor">Poor</option>
          <option value="Unknown">Unknown</option>
        </select>

        <select
          value={criticalityFilter}
          onChange={(event) => setCriticalityFilter(event.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none"
        >
          <option value="All">All Criticalities</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <button
          onClick={fetchAssets}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Asset table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="font-semibold text-slate-800">
            Registered Equipment
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Asset age is calculated automatically from the installation date.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Asset Code</th>
                <th className="px-5 py-4">Asset Name</th>
                <th className="px-5 py-4">Asset Type</th>
                <th className="px-5 py-4">Asset Age</th>
                <th className="px-5 py-4">Manufacturer</th>
                <th className="px-5 py-4">Condition</th>
                <th className="px-5 py-4">Criticality</th>
                <th className="px-5 py-4">Substation ID</th>
                <th className="px-5 py-4">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="9"
                    className="px-5 py-12 text-center text-slate-400"
                  >
                    Loading assets...
                  </td>
                </tr>
              ) : filteredAssets.length === 0 ? (
                <tr>
                  <td
                    colSpan="9"
                    className="px-5 py-12 text-center text-slate-400"
                  >
                    No matching assets found.
                  </td>
                </tr>
              ) : (
                filteredAssets.map((asset) => (
                  <tr
                    key={asset.id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4 font-semibold text-blue-600">
                      {asset.asset_code}
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {asset.name}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {asset.asset_type}
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {calculateAssetAge(asset.installation_date)}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {asset.manufacturer || '—'}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge value={asset.condition} />
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge value={asset.criticality} />
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {asset.substation_id}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => setSelectedAssetId(asset.id)}
                        className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800"
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Asset modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-200 p-6">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Register New Asset
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Enter the electrical equipment details.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateAsset} className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Asset Code *
                  </label>

                  <input
                    name="asset_code"
                    value={formData.asset_code}
                    onChange={handleFormChange}
                    placeholder="Example: TR-002"
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Asset Name *
                  </label>

                  <input
                    name="name"
                    value={formData.name}
                    onChange={handleFormChange}
                    placeholder="Example: Power Transformer 2"
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Asset Type *
                  </label>

                  <select
                    name="asset_type"
                    value={formData.asset_type}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                  >
                    <option>Transformer</option>
                    <option>Circuit Breaker</option>
                    <option>Isolator</option>
                    <option>Current Transformer</option>
                    <option>Voltage Transformer</option>
                    <option>Surge Arrester</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Manufacturer
                  </label>

                  <input
                    name="manufacturer"
                    value={formData.manufacturer}
                    onChange={handleFormChange}
                    placeholder="Manufacturer name"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Model
                  </label>

                  <input
                    name="model"
                    value={formData.model}
                    onChange={handleFormChange}
                    placeholder="Equipment model"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Installation Date *
                  </label>

                  <input
                    type="date"
                    name="installation_date"
                    value={formData.installation_date}
                    onChange={handleFormChange}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Condition *
                  </label>

                  <select
                    name="condition"
                    value={formData.condition}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                  >
                    <option>Unknown</option>
                    <option>Good</option>
                    <option>Fair</option>
                    <option>Poor</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Criticality *
                  </label>

                  <select
                    name="criticality"
                    value={formData.criticality}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Substation ID *
                  </label>

                  <input
                    type="number"
                    name="substation_id"
                    value={formData.substation_id}
                    onChange={handleFormChange}
                    placeholder="Enter an existing substation ID, e.g. 3"
                    min="1"
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                  />

                  <p className="mt-1 text-xs text-slate-400">
                    Enter the ID of an existing substation.
                  </p>
                </div>
              </div>

              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? 'Saving...' : 'Save Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default AssetInventory
