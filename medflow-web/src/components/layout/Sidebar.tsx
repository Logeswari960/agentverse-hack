import { NavLink } from 'react-router-dom';

const NAV = [
  { to: '/',          icon: '🏠', label: 'Dashboard'   },
  { to: '/triage',    icon: '🚨', label: 'Triage'      },
  { to: '/team',      icon: '👨‍⚕️', label: 'Med Team'    },
  { to: '/resources', icon: '🛏️', label: 'Resources'   },
  { to: '/risk',      icon: '📊', label: 'Risk'        },
  { to: '/comm',      icon: '📡', label: 'Alerts'      },
  { to: '/ops',       icon: '⚙️', label: 'Ops Intel'   },
  { to: '/patients',  icon: '🧑‍🤝‍🧑', label: 'Patients'   },
];

export default function Sidebar() {
  return (
    <aside className="w-56 shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🏥</span>
          <div>
            <p className="text-sm font-bold text-white leading-tight">MedFlow</p>
            <p className="text-xs text-gray-500">Agent Platform</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV.map(({ to, icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-brand-600 text-white font-medium'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <span className="text-base">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-gray-800">
        <p className="text-xs text-gray-600">v1.0.0 · MedFlow Agent</p>
      </div>
    </aside>
  );
}
