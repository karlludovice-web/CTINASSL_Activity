import "../../styles/customer/customer-settings-sidebar.css";

const sections = [
  { id: "profile", icon: "◉", title: "Profile", description: "Name and email" },
  { id: "security", icon: "⌑", title: "Security", description: "Password and access" },
  { id: "preferences", icon: "☷", title: "Review preferences", description: "Review display name" },
];

export default function CustomerSettingsSidebar({ customer, activeSection, onSectionChange }) {
  const initials = (customer?.name || "C")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <aside className="customer-settings-sidebar" aria-label="Settings sections">
      <span className="customer-settings-sidebar-label">SETTINGS</span>
      <nav className="customer-settings-sidebar-nav" aria-label="Customer settings">
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            className={`customer-settings-nav-item ${activeSection === section.id ? "active" : ""}`}
            aria-current={activeSection === section.id ? "page" : undefined}
            onClick={() => onSectionChange(section.id)}
          >
            <span className="customer-settings-nav-icon" aria-hidden="true">{section.icon}</span>
            <span>
              <strong>{section.title}</strong>
              <small>{section.description}</small>
            </span>
          </button>
        ))}
      </nav>

      <div className="customer-settings-sidebar-rule" />
      <div className="customer-settings-sidebar-user">
        <div className="customer-settings-avatar" aria-hidden="true">{initials}</div>
        <div className="customer-settings-summary-copy">
          <span className="customer-settings-account-type">CUSTOMER ACCOUNT</span>
          <strong>{customer?.name || "Ratewise customer"}</strong>
          <span>{customer?.email || "No email available"}</span>
        </div>
      </div>
    </aside>
  );
}
