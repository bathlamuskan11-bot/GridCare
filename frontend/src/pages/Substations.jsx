
import { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  X,
  Save,
  MapPin,
  Zap,
  Database,
} from 'lucide-react'

import {
  getSubstations,
  createSubstation,
  getAssets,
} from '../services/api'

const initialForm = {
  name: '',
  location: '',
  voltage_level: '',
}

export default function Substations() {
  const [substations, setSubstations] = useState([])
  const [assets, setAssets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [formData, setFormData] = useState(initialForm)

  const fetchData = async () => {
    try {
      setLoading(true)
      setError('')

      const [substationData, assetData] = await Promise.all([
        getSubstations(),
        getAssets(),
      ])

      setSubstations(substationData)
      setAssets(assetData)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load substation data.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const enrichedSubstations = useMemo(() => {
    return substations.map((substation) => {
      const linkedAssets = assets.filter(
        (asset) => asset.substation_id === substation.id
      )

      return {
        ...substation,
        assetCount: linkedAssets.length,
      }
    })
  }, [substations, assets])

  const filteredSubstations = enrichedSubstations.filter((substation) => {
    const query = search.toLowerCase()

    return (
      substation.name?.toLowerCase().includes(query) ||
      substation.location?.toLowerCase().includes(query) ||
      String(substation.voltage_level || '').toLowerCase().includes(query)
    )
  })

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleCreate = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setFormError('')

      await createSubstation({
        name: formData.name.trim(),
        location: formData.location.trim(),
        voltage_level: formData.voltage_level.trim(),
      })

      setFormData(initialForm)
      setShowForm(false)
      await fetchData()
    } catch (err) {
      setFormError(
        err.response?.data?.detail ||
        'Unable to create substation.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-100">
            Infrastructure Management
          </p>

          <h1 className="mt-1 text-2xl font-bold text-white">
            Substations
          </h1>

          <p className="mt-1 text-sm text-blue-100">
            Manage substations and their associated electrical assets.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError('')
            setShowForm(true)
          }}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus size={17} />
          Add Substation
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Substations</p>
            <Building2 className="text-blue-600" size={22} />
          </div>

          <p className="mt-3 text-[28px] font-bold text-slate-800">
            {substations.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Associated Assets</p>
            <Database className="text-emerald-600" size={22} />
          </div>

          <p className="mt-3 text-[28px] font-bold text-slate-800">
            {assets.filter((asset) => asset.substation_id != null).length}
          </p>
        </div>
      </div>

      {/* Substation Register */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Substation Register
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {filteredSubstations.length} matching substations
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search substations..."
                className="w-56 rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <button
              onClick={fetchData}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              title="Refresh"
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading substations...
          </div>
        ) : filteredSubstations.length === 0 ? (
          <div className="p-10 text-center">
            <Building2 className="mx-auto text-slate-300" size={36} />

            <p className="mt-3 font-medium text-slate-700">
              No substations found
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Add a substation or change your search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Substation</th>
                  <th className="px-5 py-4">Location</th>
                  <th className="px-5 py-4">Voltage Level</th>
                  <th className="px-5 py-4">Associated Assets</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredSubstations.map((substation) => (
                  <tr key={substation.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-medium text-slate-800">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                          <Building2 size={18} />
                        </div>

                        <div>
                          {substation.name}

                          <p className="text-xs font-normal text-slate-400">
                            ID: {substation.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      <span className="flex items-center gap-2">
                        <MapPin size={15} />
                        {substation.location}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      <span className="flex items-center gap-2">
                        <Zap size={15} className="text-amber-500" />
                        {substation.voltage_level}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {substation.assetCount} assets
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Substation Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-800">
                  Add New Substation
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Enter the substation details.
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Substation Name
                </label>

                <input
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="e.g. Pantnagar Grid Substation"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Location
                </label>

                <input
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  required
                  placeholder="e.g. Uttarakhand, India"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Voltage Level
                </label>

                <input
                  name="voltage_level"
                  value={formData.voltage_level}
                  onChange={handleChange}
                  required
                  placeholder="e.g. 220 kV"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {formError && (
                <p className="text-sm text-red-600">
                  {String(
                    Array.isArray(formError)
                      ? formError.map((item) => item.msg).join(', ')
                      : formError
                  )}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? 'Saving...' : 'Save Substation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
