import { QueryClient } from '@tanstack/react-query';
import {
  type AnyRouter,
  createRouter as createTanstackRouter,
} from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';

import { routeTree } from './routeTree.gen';

/**
 * Once hydrated, the router restores the saved scroll position or goes to the top.
 * This sends visitors that scrolled before the hydration back to the top of the
 * page. Skip it when the page is already scrolled.
 *
 * It only applies to the first render: the router sets `resetNextScroll` back to
 * `true` after skipping once.
 */
function keepScrollDuringHydration(router: AnyRouter) {
  const skipReset = () => {
    router.resetNextScroll = false;
  };

  if (window.scrollY > 0) {
    skipReset();
    return;
  }

  window.addEventListener('scroll', skipReset, { once: true });
  const unsubscribe = router.subscribe('onRendered', () => {
    window.removeEventListener('scroll', skipReset);
    unsubscribe();
  });
}

export function createRouter() {
  const queryClient = new QueryClient();

  const router = createTanstackRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: 'intent',
    defaultErrorComponent: (err) => <p>{err.error.stack}</p>,
    defaultNotFoundComponent: () => <p>not found</p>,
    scrollRestoration: true,
    // makes the restoration of the scroll position "instantaneous"
    // when going back to a previously visited page
    scrollRestorationBehavior: 'instant',
  });

  if (typeof window !== 'undefined') {
    keepScrollDuringHydration(router);
  }

  setupRouterSsrQueryIntegration({
    router,
    queryClient,
    // optional:
    // handleRedirects: true,
    // wrapQueryClient: true,
  });

  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createRouter>;
  }
}
