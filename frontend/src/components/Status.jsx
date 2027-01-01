/** Loading, failure and empty states for a list or a page of content. */
export function Loading({ label = 'Loading' }) {
  return (
    <div className="status" role="status">
      <span className="status__orbit" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function Failed({ error, retry }) {
  return (
    <div className="status" role="alert">
      <p>{error.message}</p>
      {retry && <button type="button" className="button button--quiet" onClick={retry}>Try again</button>}
    </div>
  );
}
