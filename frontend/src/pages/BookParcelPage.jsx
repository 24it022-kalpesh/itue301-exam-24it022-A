import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function BookParcelPage() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [hubs, setHubs] = useState([])
  const [originHub, setOriginHub] = useState('')
  const [destinationCity, setDestinationCity] = useState('')
  const [weightKg, setWeightKg] = useState('')
  const [serviceType, setServiceType] = useState('standard')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    const fetchHubs = async () => {
      try {
        const response = await fetch(`${API_URL}/api/v1/hubs`, {
          signal: controller.signal,
        })
        const result = await response.json()

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Unable to load available hubs.')
        }

        setHubs(result.data || [])
      } catch (hubError) {
        if (hubError.name !== 'AbortError') {
          setError(hubError.message || 'Unable to load available hubs.')
        }
      }
    }

    fetchHubs()
    return () => controller.abort()
  }, [])

  const numericWeight = Number(weightKg)
  const hasValidWeight = weightKg !== '' && Number.isFinite(numericWeight) && numericWeight >= 0.1 && numericWeight <= 30
  const baseCharge = hasValidWeight ? 50 + 20 * numericWeight : 0
  const estimatedCharge = hasValidWeight
    ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
    : null

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')

    if (!originHub.trim() || !destinationCity.trim() || !hasValidWeight) {
      setError('Enter an origin hub and destination, and a weight between 0.1 kg and 30 kg.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId: originHub,
          destinationCity: destinationCity.trim(),
          weightKg: numericWeight,
          serviceType,
        }),
      })
      const result = await response.json()

      if (response.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to book your parcel.')
      }

      setNotice(`Parcel booked successfully. Tracking ID: ${result.data.trackingId}`)
    } catch (bookingError) {
      setError(bookingError.message || 'Unable to book your parcel.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="page-container">
      <section className="page-heading">
        <div>
          <span className="eyebrow">SHIP WITH SWIFTPARCEL</span>
          <h1>Book a parcel</h1>
          <p>Tell us where it is going and choose the service that suits you.</p>
        </div>
        <div className="heading-mark" aria-hidden="true">01</div>
      </section>

      <div className="booking-layout">
        <form className="panel booking-form" onSubmit={handleSubmit}>
          <div className="panel-heading">
            <div className="step-number">1</div>
            <div>
              <h2>Shipment details</h2>
              <p className="muted-copy">Add the origin, destination and parcel weight.</p>
            </div>
          </div>
          <div className="form-stack">
            <label className="field">
              <span>Origin hub</span>
              <select
                value={originHub}
                onChange={(event) => setOriginHub(event.target.value)}
                required
              >
                <option value="">Select an origin hub</option>
                {hubs
                  .filter((hub) => hub.isOperational)
                  .map((hub) => (
                    <option key={hub._id} value={hub._id}>
                      {hub.name} - {hub.city}
                    </option>
                  ))}
              </select>
            </label>
            <label className="field">
              <span>Destination city</span>
              <input
                type="text"
                value={destinationCity}
                onChange={(event) => setDestinationCity(event.target.value)}
                placeholder="e.g. Ahmedabad"
                required
              />
            </label>
            <div className="form-row">
              <label className="field">
                <span>Weight (kg)</span>
                <input
                  type="number"
                  value={weightKg}
                  onChange={(event) => setWeightKg(event.target.value)}
                  min="0.1"
                  max="30"
                  step="0.1"
                  placeholder="0.0"
                  required
                />
              </label>
              <label className="field">
                <span>Service type</span>
                <select value={serviceType} onChange={(event) => setServiceType(event.target.value)}>
                  <option value="standard">Standard</option>
                  <option value="express">Express</option>
                </select>
              </label>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            {notice && <p className="form-success" role="status">{notice}</p>}
            <button className="button button-primary button-wide" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Booking parcel…' : 'Book parcel'}
            </button>
          </div>
        </form>

        <aside className="estimate-panel">
          <div className="estimate-icon" aria-hidden="true">↗</div>
          <span className="eyebrow eyebrow-light">YOUR ESTIMATE</span>
          <h2>{estimatedCharge === null ? '₹—' : `₹${estimatedCharge}`}</h2>
          <p>
            {estimatedCharge === null
              ? 'Enter a valid parcel weight to calculate your estimated charge.'
              : `${serviceType === 'express' ? 'Express' : 'Standard'} delivery estimate`}
          </p>
          <div className="estimate-divider" />
          <div className="estimate-formula">
            <span>Base rate</span>
            <strong>₹50 + ₹20 per kg</strong>
          </div>
          {serviceType === 'express' && (
            <div className="estimate-formula">
              <span>Express service</span>
              <strong>× 1.5</strong>
            </div>
          )}
          <p className="estimate-note">Final charge is confirmed when your parcel is booked.</p>
        </aside>
      </div>
    </main>
  )
}

export default BookParcelPage
