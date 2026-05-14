interface ErrorMessageProps {
  message: string
  onDismiss?: () => void
}

export default function ErrorMessage({ message, onDismiss }: ErrorMessageProps) {
  return (
    <div className="error-message">
      <span>{message}</span>
      {onDismiss && (
        <button className="dismiss-btn" onClick={onDismiss}>
          &times;
        </button>
      )}
    </div>
  )
}
