import { useState } from 'react'
import type { Ref } from 'react'

interface PasswordFieldProps {
  id: string
  name: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
  invalid?: boolean
  describedBy?: string
  minLength?: number
  inputRef?: Ref<HTMLInputElement>
}

export default function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  autoComplete,
  invalid = false,
  describedBy,
  minLength,
  inputRef,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          ref={inputRef}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          required
          minLength={minLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy || undefined}
          className="field-input pr-24"
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-pressed={visible}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          className="absolute inset-y-0 right-0 inline-flex min-h-11 min-w-11 items-center justify-center rounded-r-maxan-md px-3 text-sm font-semibold text-maxan-primary hover:text-maxan-primary-hover"
        >
          {visible ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
    </div>
  )
}
