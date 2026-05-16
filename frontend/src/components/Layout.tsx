import { NavLink, Outlet } from 'react-router-dom';

export default function Layout() {
  return (
    <div className="min-h-screen bg-(--bg) text-(--text)">
      <nav className="border-b border-(--border) px-8 py-4 flex gap-6">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `text-sm font-semibold transition-colors ${
              isActive ? 'text-(--accent)' : 'text-(--text) hover:text-(--text-h)'
            }`
          }
        >
          Food Log
        </NavLink>
        <NavLink
          to="/recipes"
          className={({ isActive }) =>
            `text-sm font-semibold transition-colors ${
              isActive ? 'text-(--accent)' : 'text-(--text) hover:text-(--text-h)'
            }`
          }
        >
          Recipes
        </NavLink>
      </nav>

      <main className="p-8">
        <Outlet />
      </main>
    </div>
  );
}
