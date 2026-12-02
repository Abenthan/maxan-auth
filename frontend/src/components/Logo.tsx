interface LogoProps {
  className?: string
}

export default function Logo({ className = 'h-10 w-auto' }: LogoProps) {
  return (
    <img
      src="/images/logo.svg"
      alt="Maxan Sistemas"
      width={1856}
      height={475}
      className={className}
    />
  )
}
