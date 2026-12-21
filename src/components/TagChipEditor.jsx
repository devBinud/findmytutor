import { useState } from 'react'
import { FaPlus, FaXmark } from 'react-icons/fa6'

// Tactile chip editor: shows selected tags with remove buttons, lets tutors type
// custom values (Enter or Add), and offers optional one-tap preset suggestions.
export default function TagChipEditor({
  id,
  label,
  helper,
  values = [],
  onChange,
  suggestions = [],
  placeholder = 'Type and press Add…',
  required = false,
  tone = 'emerald',
}) {
  const [draft, setDraft] = useState('')

  const hasValue = (item) =>
    values.some((v) => v.toLowerCase() === item.toLowerCase())

  const addValue = (raw) => {
    const cleaned = (raw || '').trim()
    if (!cleaned) return
    if (hasValue(cleaned)) {
      setDraft('')
      return
    }
    onChange([...values, cleaned])
    setDraft('')
  }

  const removeValue = (target) => {
    onChange(values.filter((v) => v !== target))
  }

  const toggleSuggestion = (item) => {
    if (hasValue(item)) {
      removeValue(values.find((v) => v.toLowerCase() === item.toLowerCase()))
    } else {
      onChange([...values, item])
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addValue(draft)
    }
  }

  return (
    <div className="tce-field">
      {label && (
        <label htmlFor={id} className="tce-label">
          {label} {required && <span className="tce-req">*</span>}
        </label>
      )}
      {helper && <p className="tce-helper">{helper}</p>}

      {/* Selected chips */}
      {values.length > 0 ? (
        <div className="tce-selected-row">
          {values.map((val) => (
            <span key={val} className={`tce-chip tce-chip-${tone}`}>
              <span>{val}</span>
              <button
                type="button"
                className="tce-chip-remove"
                onClick={() => removeValue(val)}
                aria-label={`Remove ${val}`}
              >
                <FaXmark size={10} />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="tce-empty">None added yet — pick below or type your own.</p>
      )}

      {/* Custom input + Add button */}
      <div className="tce-input-row">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          maxLength={60}
        />
        <button
          type="button"
          className="tce-add-btn"
          onClick={() => addValue(draft)}
          disabled={!draft.trim()}
        >
          <FaPlus size={11} />
          <span>Add</span>
        </button>
      </div>

      {/* Quick-add preset suggestions */}
      {suggestions.length > 0 && (
        <div className="tce-suggestions">
          <span className="tce-sug-label">Quick add:</span>
          <div className="tce-sug-list">
            {suggestions.map((sug) => {
              const active = hasValue(sug)
              return (
                <button
                  key={sug}
                  type="button"
                  className={`tce-sug-btn ${active ? 'is-active' : ''}`}
                  onClick={() => toggleSuggestion(sug)}
                >
                  {active ? '✓ ' : '+ '}
                  {sug}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
