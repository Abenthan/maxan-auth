export const PASSWORD_MIN_LENGTH = 6

interface PasswordRequirementsProps {
  id: string
  password: string
  confirmation?: string
}

function Requirement({ met, children }: { met: boolean; children: string }) {
  return (
    <li className={met ? 'text-maxan-success' : 'text-maxan-text-muted'}>
      <span className="sr-only">{met ? 'Cumplido: ' : 'Pendiente: '}</span>
      {children}
    </li>
  )
}

export default function PasswordRequirements({ id, password, confirmation }: PasswordRequirementsProps) {
  const lengthMet = password.length >= PASSWORD_MIN_LENGTH
  const matchMet = confirmation !== undefined && confirmation.length > 0 && confirmation === password

  return (
    <ul id={id} className="mt-2 space-y-1 text-sm" aria-label="Requisitos de la contraseña">
      <Requirement met={lengthMet}>{`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`}</Requirement>
      {confirmation !== undefined && <Requirement met={matchMet}>Las contraseñas coinciden</Requirement>}
    </ul>
  )
}
