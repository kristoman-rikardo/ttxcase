import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, ChevronDown } from 'lucide-react'

const navItems = [
  'Om systemet',
  'Priser',
  'Integrasjoner',
  'Regnskapsførere',
  'Hjelp og læring',
  'Om oss',
]

export default function Navbar() {
  const [activeItem, setActiveItem] = useState<string | null>(null)
  const navigate = useNavigate()

  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center flex-shrink-0">
          <img src="/logo.svg" alt="Tripletex" className="h-7 w-auto" />
        </Link>

        {/* Nav items */}
        <nav className="hidden lg:flex items-center gap-1 ml-8">
          {navItems.map((item) => (
            <button
              key={item}
              onMouseEnter={() => setActiveItem(item)}
              onMouseLeave={() => setActiveItem(null)}
              className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-gray-700 hover:text-anthracite rounded-md hover:bg-gray-50 transition-colors"
            >
              {item}
              <ChevronDown size={14} className="text-gray-400" />
            </button>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-3 ml-auto">
          <button className="text-gray-500 hover:text-anthracite p-2 rounded-md hover:bg-gray-50 transition-colors">
            <Search size={18} />
          </button>
          <button
            onClick={() => {}}
            className="px-4 py-2 text-sm font-semibold text-primary border border-primary/30 bg-secondary hover:bg-secondary-hover rounded-lg transition-colors"
          >
            Logg inn
          </button>
<button
            onClick={() => {}}
            className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors"
          >
            Prøv gratis
          </button>
        </div>
      </div>
    </header>
  )
}

