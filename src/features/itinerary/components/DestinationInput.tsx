"use client"

import React, { useEffect, useRef, useState } from "react"
import { usePlaceSearch } from "@/features/itinerary/hooks/usePlaceSearch"
import { useDebounce } from "@/hooks/useDebounce"

type Suggestion = {
  place_id?: number
  display_name: string
  lat: string
  lon: string
}

export default function DestinationInput({
  id,
  value,
  onChange,
  onSelect,
  placeholder = "Enter destination (e.g., Paris, France)",
  disabled = false,
  required = false,
}: {
  id?: string
  value: string
  onChange: (v: string) => void
  onSelect?: (s: Suggestion) => void
  placeholder?: string
  disabled?: boolean
  required?: boolean
}) {
  const query = value || ""
  const [showSuggestions, setShowSuggestions] = useState(Boolean(value))
  const [active, setActive] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement | null>(null)
  const debouncedQuery = useDebounce(query, 300)
  const placesQuery = usePlaceSearch(debouncedQuery, !disabled)
  const isSearching = !disabled && Boolean(query.trim()) && query !== debouncedQuery
  const loading = isSearching || placesQuery.isFetching
  const suggestions: Suggestion[] = showSuggestions && !disabled && !isSearching
    ? (Array.isArray(placesQuery.data) ? placesQuery.data : []).map((item) => ({
      place_id: item.place_id,
      display_name: item.display_name,
      lat: item.lat,
      lon: item.lon,
    }))
    : []

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (!ref.current) return
      if (!(e.target instanceof Node)) return
      if (!ref.current.contains(e.target)) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
  }, [])

  const handleSelect = (s: Suggestion) => {
    setShowSuggestions(false)
    onChange(s.display_name)
    if (onSelect) onSelect(s)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!suggestions.length) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActive((prev) => (prev === null ? 0 : Math.min(suggestions.length - 1, prev + 1)))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActive((prev) => (prev === null ? suggestions.length - 1 : Math.max(0, prev - 1)))
    } else if (e.key === "Enter") {
      if (active !== null) {
        e.preventDefault()
        handleSelect(suggestions[active])
      }
    }
  }

  return (
    <div className="position-relative" ref={ref}>
      <input
        id={id}
        type="text"
        className="form-control"
        value={query}
        required={required}
        onChange={(e) => {
          setShowSuggestions(true)
          setActive(null)
          onChange(e.target.value)
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-autocomplete="list"
        aria-expanded={suggestions.length > 0}
        disabled={disabled}
        readOnly={disabled}
      />

      {suggestions.length > 0 && (
        <ul
          className="list-group position-absolute w-100 shadow-sm rounded"
          style={{ zIndex: 2000, maxHeight: 240, overflowY: "auto", top: "calc(100% + 0.25rem)" }}
          role="listbox"
        >
          {suggestions.map((s, i) => (
            <li
              key={s.place_id ?? `${s.lat}-${s.lon}-${i}`}
              className={`list-group-item list-group-item-action text-break ${i === active ? "active" : ""}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                // use onMouseDown to avoid blur before click
                e.preventDefault()
                handleSelect(s)
              }}
              style={{ cursor: "pointer" }}
            >
              {s.display_name}
            </li>
          ))}
        </ul>
      )}

      {loading && (
        <div className="position-absolute" style={{ right: 8, top: 8 }}>
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        </div>
      )}
      {placesQuery.isError ? (
        <small className="form-text text-danger" role="status">
          Location suggestions are temporarily unavailable.
        </small>
      ) : null}
    </div>
  )
}
