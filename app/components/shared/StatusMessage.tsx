interface StatusMessageProps {
  message: string;
  variant?: 'error' | 'info' | 'success';
}

export default function StatusMessage({
  message,
  variant = 'error',
}: StatusMessageProps) {
  const styles = {
    error: 'bg-red-50 text-red-900',
    info: 'bg-blue-50 text-blue-700',
    success: 'bg-green-50 text-green-700',
  };

  return (
    <p
      role={variant === 'error' ? 'alert' : 'status'}
      className={`mt-4 rounded-lg p-3 text-sm ${styles[variant]}`}
    >
      {message}
    </p>
  );
}
