/** Fills the window while the code of a page is on its way. */
export function PageLoading() {
  return (
    <div className="page-loading" role="status" data-testid="page-loading">
      <div className="spinner-border text-warning" aria-hidden="true" />
      <div>Loading…</div>
    </div>
  );
}
