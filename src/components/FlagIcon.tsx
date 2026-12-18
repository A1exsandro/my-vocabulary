import type { StudyLanguage } from "../utils/languages"

type FlagIconProps = {
  language: StudyLanguage
  className?: string
}

/**
 * Simplified flags as inline SVG: Windows browsers do not draw flag emojis
 * and show the letters instead. English uses the US flag, as in mobile.
 */
const FlagIcon = ({ language, className = "h-4 w-6" }: FlagIconProps) => {
  if (language === "en") {
    return (
      <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
        <rect width="24" height="16" fill="#fff" />
        {[0, 2, 4, 6, 8, 10, 12].map((row) => (
          <rect key={row} y={(row * 16) / 13} width="24" height={16 / 13} fill="#b22234" />
        ))}
        <rect width="10" height={(7 * 16) / 13} fill="#3c3b6e" />
      </svg>
    )
  }

  if (language === "es") {
    return (
      <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
        <rect width="24" height="16" fill="#aa151b" />
        <rect y="4" width="24" height="8" fill="#f1bf00" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
      <rect width="24" height="16" fill="#009c3b" />
      <path d="M12 1.6 22 8 12 14.4 2 8Z" fill="#ffdf00" />
      <circle cx="12" cy="8" r="3.6" fill="#002776" />
    </svg>
  )
}

export default FlagIcon
