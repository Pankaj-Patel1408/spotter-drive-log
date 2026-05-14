import { useState, useEffect, useRef, useCallback } from 'react'
import axios from 'axios'
import './LocationInput.css'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

interface Suggestion {
  display_name: string
  short_name: string
}

interface LocationInputProps {
  name: string
  value: string
  onChange: (name: string, value: string) => void
  placeholder?: string
  disabled?: boolean
}

export default function LocationInput({
  name,
  value,
  onChange,
  placeholder,
  disabled,
}: LocationInputProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const isSelectedRef = useRef(false)

  const fetchSuggestions = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSuggestions([])
      setOpen(false)
      return
    }
    try {
      const res = await axios.get(`${API_BASE}/trips/autocomplete/`, { params: { q: query } })
      setSuggestions(res.data)
      setOpen(res.data.length > 0)
      setActiveIndex(-1)
    } catch {
      setSuggestions([])
      setOpen(false)
    }
  }, [])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value
    isSelectedRef.current = false
    onChange(name, val)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => fetchSuggestions(val), 300)
  }

  function handleSelect(suggestion: Suggestion) {
    isSelectedRef.current = true
    onChange(name, suggestion.short_name)
    setSuggestions([])
    setOpen(false)
    setActiveIndex(-1)
  }

  function handleBlur() {
    if (!isSelectedRef.current) {
      onChange(name, '')
      setSuggestions([])
      setOpen(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(i => Math.min(i + 1, suggestions.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault()
      handleSelect(suggestions[activeIndex])
    } else if (e.key === 'Escape') {
      setOpen(false)
      onChange(name, '')
      isSelectedRef.current = false
    }
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="location-input-wrapper" ref={containerRef}>
      <input
        name={name}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
      />
      {open && (
        <ul className="location-suggestions">
          {suggestions.map((s, i) => (
            <li
              key={i}
              className={i === activeIndex ? 'active' : ''}
              onMouseDown={() => handleSelect(s)}
            >
              <span className="suggestion-short">{s.short_name}</span>
              <span className="suggestion-full">{s.display_name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
