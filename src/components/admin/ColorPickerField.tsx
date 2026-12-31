'use client'

import React, { useState } from 'react'
import { FieldError, FieldLabel, useField, useForm } from '@payloadcms/ui'
import type { TextFieldClientComponent } from 'payload'
import { Palette } from 'lucide-react'
import {
  COLOR_CHART_GROUPS,
  COLOR_FIELD_DEFAULTS,
  formatColorValues,
} from '@/lib/designTheme'

function broadcastLiveColorChange(fieldName: string, hexValue: string) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent('sankara-color-live-change', {
      detail: { name: fieldName, value: hexValue },
    }),
  )
}

export const ColorPickerField: TextFieldClientComponent = ({ field, path, readOnly }) => {
  const fieldPath = path || field.name
  const { value, setValue, showError, errorMessage } = useField<string>({ path: fieldPath })
  const { dispatchFields, getDataByPath } = useForm()
  const [chartOpen, setChartOpen] = useState(false)

  const defaultHex = COLOR_FIELD_DEFAULTS[field.name] || '#142c4d'
  const stringValue = typeof value === 'string' ? value.trim() : defaultHex
  const pickerHex = /^#[0-9a-fA-F]{6}$/.test(stringValue) ? stringValue : defaultHex
  const values = formatColorValues(pickerHex)

  const applyColor = (nextHex: string) => {
    setValue(nextHex)
    // Mark preset as 'custom' so preview and Save never overwrite the user's chosen color
    try {
      const currentPreset = getDataByPath<string>('colorPreset')
      if (currentPreset && currentPreset !== 'custom') {
        dispatchFields({
          type: 'UPDATE',
          path: 'colorPreset',
          value: 'custom',
        })
      }
    } catch {
      // Safe fallback if outside a form context
    }
    broadcastLiveColorChange(field.name, nextHex)
  }

  return (
    <div className={`sankara-color-field${showError ? ' error' : ''}`}>
      <FieldLabel label={field.label} path={path} required={field.required} />
      <FieldError message={errorMessage} path={path} showError={showError} />

      <div className="sankara-color-controls">
        <input
          type="color"
          value={pickerHex}
          disabled={Boolean(readOnly)}
          onInput={(e) => applyColor((e.target as HTMLInputElement).value)}
          onChange={(e) => applyColor(e.target.value)}
          aria-label={`Select color for ${String(field.label || field.name)}`}
          className="sankara-color-native"
        />
        <input
          type="text"
          value={stringValue}
          disabled={Boolean(readOnly)}
          onChange={(e) => applyColor(e.target.value)}
          placeholder={defaultHex}
          className="sankara-color-hex-input"
        />
        <button
          type="button"
          disabled={Boolean(readOnly)}
          onClick={() => setChartOpen((v) => !v)}
          className={`sankara-upload-btn is-compact${chartOpen ? ' is-primary' : ''}`}
        >
          <Palette size={13} strokeWidth={2} />
          <span>{chartOpen ? 'Hide Color Chart' : 'Color Chart'}</span>
        </button>
        <button
          type="button"
          disabled={Boolean(readOnly)}
          onClick={() => applyColor(defaultHex)}
          className="sankara-upload-btn is-compact"
        >
          Reset ({defaultHex})
        </button>
      </div>

      {/* Live Color Values Bar (HEX / RGB / HSL) */}
      <div className="sankara-color-values-bar" aria-live="polite">
        <span className="sankara-color-chip" style={{ backgroundColor: values.hex }} />
        <span>
          <strong>HEX:</strong> {values.hex}
        </span>
        <span>&middot;</span>
        <span>
          <strong>RGB:</strong> {values.rgb}
        </span>
        <span>&middot;</span>
        <span>
          <strong>HSL:</strong> {values.hsl}
        </span>
      </div>

      {/* Expandable Interactive Visual Color Chart */}
      {chartOpen && !readOnly && (
        <div className="sankara-color-chart-popover">
          {COLOR_CHART_GROUPS.map((group) => (
            <div key={group.groupName} className="sankara-color-chart-group">
              <span className="sankara-color-chart-group-label">{group.groupName}</span>
              <div className="sankara-color-chart-swatches">
                {group.swatches.map((sw) => {
                  const selected = pickerHex.toLowerCase() === sw.hex.toLowerCase()
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={`${sw.name} (${sw.hex.toUpperCase()})`}
                      aria-label={`${sw.name} ${sw.hex}`}
                      className={`sankara-chart-tile${selected ? ' is-selected' : ''}`}
                      style={{ backgroundColor: sw.hex }}
                      onClick={() => applyColor(sw.hex)}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {typeof field.admin?.description === 'string' && (
        <div className="sankara-color-desc">{field.admin.description}</div>
      )}
    </div>
  )
}
