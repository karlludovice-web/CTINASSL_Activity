import "../../styles/business/business.css";

const items = [
  { id: "dashboard", icon: "▦", label: "Dashboard" },
  { id: "businesses", icon: "▣", label: "Businesses" },
  { id: "business-reviews", icon: "★", label: "Business Reviews" },
];

export default function BusinessSidebar({ owner, activeSection, onSectionChange }) {
  return (
    <aside className="business-sidebar" aria-label="Business dashboard navigation">
      <span className="business-sidebar-title">BUSINESS MENU</span>
      <nav className="business-sidebar-nav" aria-label="Business sections">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`business-sidebar-link ${activeSection === item.id ? "active" : ""}`}
            aria-current={activeSection === item.id ? "page" : undefined}
            onClick={() => onSectionChange(item.id)}
          >
            <span className="business-sidebar-icon" aria-hidden="true">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
      <div className="business-sidebar-divider" />
      <div className="business-sidebar-account">
        <span className="business-sidebar-initials">{(owner?.ownerName || "B").trim().slice(0, 1).toUpperCase()}</span>
        <span><small>SIGNED IN AS</small><strong>{owner?.ownerName || "Business owner"}</strong></span>
      </div>
    </aside>
  );
}
