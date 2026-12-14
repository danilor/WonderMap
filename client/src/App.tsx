import { Suspense } from 'react';
import type { ReactNode } from 'react';
import { LoadBoundary } from './components/LoadBoundary';
import { PageFailed } from './components/PageFailed';
import { PageLoading } from './components/PageLoading';
import { HomePage } from './pages/HomePage';
import { lazyComponent } from './utils/lazyComponent';
import { useRoute } from './utils/router';

// The library is all that most visits start with. The studio brings the renderer and all the art with it (the bulk of
// the app) and the art browser is a curator's tool, so each is fetched when its page is opened.
const EditorPage = lazyComponent(() => import('./pages/EditorPage'), 'EditorPage');
const GalleryPage = lazyComponent(() => import('./pages/GalleryPage'), 'GalleryPage');

function Loadable({ children }: { children: ReactNode }) {
  return (
    <LoadBoundary fallback={<PageFailed />}>
      <Suspense fallback={<PageLoading />}>{children}</Suspense>
    </LoadBoundary>
  );
}

/** Top-level page switch. Routes: `#/` library, `#/editor/:id` painting studio, `#/gallery` art browser. */
export function App() {
  const route = useRoute();
  const [page, id] = route.path;

  switch (page) {
    case 'editor':
      return id ? (
        <Loadable key={`editor/${id}`}>
          <EditorPage id={id} />
        </Loadable>
      ) : (
        <HomePage />
      );
    case 'gallery':
      return (
        <Loadable key="gallery">
          <GalleryPage route={route} />
        </Loadable>
      );
    default:
      return <HomePage />;
  }
}
