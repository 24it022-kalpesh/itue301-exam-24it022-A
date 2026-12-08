const statusColors = {
  booked: '#3478f6',
  'in-transit': '#ec8b27',
  'out-for-delivery': '#8955d8',
  delivered: '#21845a',
  cancelled: '#7b8491',
}

function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const statusColor = statusColors[status] || statusColors.booked

  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div>
          <span className="eyebrow">TRACKING ID</span>
          <h3 className="tracking-id">{trackingId}</h3>
        </div>
        <span className="status-badge" style={{ '--status-color': statusColor }}>
          {status}
        </span>
      </div>
      <div className="parcel-details">
        <div className="parcel-detail">
          <span className="eyebrow">DESTINATION</span>
          <strong>{destinationCity}</strong>
        </div>
        <div className="parcel-detail">
          <span className="eyebrow">WEIGHT</span>
          <strong>{weightKg} kg</strong>
        </div>
        <div className="parcel-detail">
          <span className="eyebrow">SERVICE</span>
          <strong className="service-value">
            {serviceType}
            {serviceType === 'express' && <span className="express-badge">EXPRESS</span>}
          </strong>
        </div>
        <div className="parcel-detail">
          <span className="eyebrow">CHARGE</span>
          <strong>₹{charge}</strong>
        </div>
      </div>
      {status === 'booked' && (
        <button className="button button-outline cancel-button" type="button" onClick={() => onCancel(trackingId)}>
          Cancel parcel
        </button>
      )}
    </article>
  )
}

export default ParcelCard
