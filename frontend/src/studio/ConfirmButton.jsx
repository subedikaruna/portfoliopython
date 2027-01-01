import { useEffect, useState } from 'react';

/** Asks once more, in place, before doing something that cannot be undone. */
export default function ConfirmButton({ label, confirm = 'Confirm', onConfirm }) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return undefined;
    const id = setTimeout(() => setAsking(false), 5000);
    return () => clearTimeout(id);
  }, [asking]);
  return (
    <button
      type="button"
      className={`text-button text-button--danger${asking ? ' is-asking' : ''}`}
      onClick={() => { if (asking) onConfirm(); setAsking(!asking); }}
    >
      {asking ? confirm : label}
    </button>
  );
}
