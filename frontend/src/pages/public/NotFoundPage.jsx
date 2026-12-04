import { ButtonLink } from '@/components/common/Button';
import { Seo } from '@/components/common/Seo';

export function NotFound({ title = 'Page not found', message = 'The address may be mistyped, or the page has moved.', action }) {
  return (
    <div className="container-page py-20 text-center">
      <Seo title={title} noindex />
      <h1>{title}</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">{message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {action && <ButtonLink to={action.to}>{action.label}</ButtonLink>}
        <ButtonLink to="/" variant="secondary">Go to the home page</ButtonLink>
      </div>
    </div>
  );
}

export default function NotFoundPage() {
  return <NotFound />;
}
