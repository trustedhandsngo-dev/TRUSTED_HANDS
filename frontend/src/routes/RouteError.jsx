import { useRouteError } from 'react-router';

export function RouteError() {
  const error = useRouteError();
  const stale = /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(error?.message ?? '');
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center" role="alert">
      <h1 className="!text-2xl">{stale ? 'This page needs a reload' : 'Something went wrong'}</h1>
      <p className="mt-3 text-muted">{stale ? 'The site was updated or the connection dropped.' : 'The page could not be shown. Reloading usually helps.'}</p>
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
        <a className="btn btn-secondary" href="/">Go to the home page</a>
      </div>
    </div>
  );
}
