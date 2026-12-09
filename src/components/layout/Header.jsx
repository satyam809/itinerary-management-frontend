import SignOutButton from "@/features/auth/components/SignOutButton"

function MenuIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  )
}

export default function Header({ menuOpen = false, onMenuClick }) {
  return (
    <header className="app-header d-flex align-items-center justify-content-between">
      <button
        type="button"
        className="app-header-menu-button d-md-none"
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        aria-expanded={menuOpen}
        aria-controls="app-sidebar"
        onClick={onMenuClick}
      >
        <MenuIcon />
      </button>
      <div className="app-header-actions">
        <SignOutButton />
      </div>
    </header>
  )
}
