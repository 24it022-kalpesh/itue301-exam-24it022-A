import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function NavBar() {
  const { customer, role, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <header className="topbar">
      <Link className="brand" to="/book" aria-label="SwiftParcel home">
        <span className="brand-mark">S</span>
        <span>SwiftParcel</span>
      </Link>
      <nav className="primary-nav" aria-label="Main navigation">
        {role === 'agent' ? (
          <NavLink to="/agent" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Agent panel
          </NavLink>
        ) : (
          <>
            <NavLink to="/book" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              Book a parcel
            </NavLink>
            <NavLink
              to="/my-parcels"
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              My parcels
            </NavLink>
          </>
        )}
      </nav>
      <div className="account-actions">
        <span className="account-name">{customer?.name || customer?.email}</span>
        <button className="button button-quiet button-small" type="button" onClick={handleLogout}>
          Sign out
        </button>
      </div>
    </header>
  )
}

export default NavBar
