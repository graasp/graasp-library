/// <reference types="vite/client" />
import { hydrateRoot } from 'react-dom/client';

import * as Sentry from '@sentry/tanstackstart-react';
import { StartClient } from '@tanstack/react-start';

import { APP_VERSION } from './config/env';
import { createRouter } from './router';

const router = createRouter();

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  release: `graasp-library@${APP_VERSION}`,
  integrations: [
    Sentry.tanstackRouterBrowserTracingIntegration(router),
    Sentry.replayIntegration(),
  ],

  // Set tracesSampleRate to 1.0 to capture 100%
  // of transactions for tracing.
  tracesSampleRate: 1.0,

  // Drop hydration errors in the browser. Sentry's inbound filter discards the
  // error event, but the replay it triggers is still sent and uses up the quota.
  ignoreErrors: [/Minified React error #(418|423|425)\b/, /hydrat/i],

  // Capture Replay for 1% of all sessions,
  // plus for 10% of sessions with an error.
  replaysSessionSampleRate: 0.01,
  replaysOnErrorSampleRate: 0.1,

  // Setting this option to true will send default PII data to Sentry.
  // For example, automatic IP address collection on events
  sendDefaultPii: true,
});

hydrateRoot(document, <StartClient router={router} />);
