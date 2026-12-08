import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ParcelCard from '../components/ParcelCard'
import { useAuth } from '../context/AuthContext'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function MyParcelsPage() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [parcels, setParcels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  useEffect(() => {
    const controller = new AbortController()

    const fetchParcels = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })
        const result = await response.json()

        if (response.status === 401) {
          logout()
          navigate('/', { replace: true })
          return
        }

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Unable to load your parcels. Please try again.')
        }

        setParcels(result.data || [])
      } catch (fetchError) {
        if (fetchError.name !== 'AbortError') {
          setError('Unable to load your parcels. Please try again.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchParcels()
    return () => controller.abort()
  }, [token, logout, navigate])

  const handleCancel = async (trackingId) => {
    const parcel = parcels.find((item) => item.trackingId === trackingId)
    if (!parcel) return

    try {
      const response = await fetch(`${API_URL}/api/v1/parcels/${parcel._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const result = await response.json()

      if (response.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to cancel this parcel.')
      }

      setParcels((currentParcels) =>
        currentParcels.map((item) => (item._id === result.data._id ? result.data : item)),
      )
    } catch (cancelError) {
      setError(cancelError.message || 'Unable to load your parcels. Please try again.')
    }
  }

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter)

  return (
    <main className="page-container">
      <section className="page-heading">
        <div>
          <span className="eyebrow">YOUR SHIPMENTS</span>
          <h1>My parcels</h1>
          <p>View delivery progress and manage your booked parcels.</p>
        </div>
      </section>
      <section className="panel parcel-list-panel">
        <div className="panel-heading">
          <div>
            <h2>Parcel history</h2>
            <p className="muted-copy">{filteredParcels.length} parcel(s)</p>
          </div>
          <label className="field filter-field">
            <span>Status filter</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="All">All</option>
              <option value="booked">booked</option>
              <option value="in-transit">in-transit</option>
              <option value="out-for-delivery">out-for-delivery</option>
              <option value="delivered">delivered</option>
              <option value="cancelled">cancelled</option>
            </select>
          </label>
        </div>
        {loading && <p className="loading-state" role="status">Loading your parcels…</p>}
        {!loading && error && <p className="form-error" role="alert">{error}</p>}
        {!loading && !error && filteredParcels.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon" aria-hidden="true">↗</div>
            <h3>No parcels to show</h3>
            <p>There are no parcels matching the selected status.</p>
          </div>
        )}
        {!loading && !error && filteredParcels.length > 0 && (
          <div className="parcel-grid">
            {filteredParcels.map((parcel) => (
              <ParcelCard
                key={parcel._id}
                trackingId={parcel.trackingId}
                destinationCity={parcel.destinationCity}
                weightKg={parcel.weightKg}
                serviceType={parcel.serviceType}
                status={parcel.status}
                charge={parcel.charge}
                onCancel={handleCancel}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default MyParcelsPage
