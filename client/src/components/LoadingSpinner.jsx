export default function LoadingSpinner({ fullScreen = false, label = 'Loading...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? 'min-h-[60vh]' : 'py-10'
      }`}
    >
      <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      <span className="text-sm text-slate-600 font-medium">{label}</span>
    </div>
  );
}
