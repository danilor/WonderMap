/** Shown in place of a page whose code could not be loaded. */
export function PageFailed() {
  return (
    <div className="page-loading" role="alert" data-testid="page-failed">
      <i className="bi bi-exclamation-triangle fs-1" />
      <div className="text-center px-3">This page could not be loaded. Check your connection and reload; if WonderMap was just updated, reloading fetches the new version.</div>
      <div className="d-flex gap-2">
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          Reload
        </button>
        <a className="btn btn-outline-light" href="#/">
          My maps
        </a>
      </div>
    </div>
  );
}
