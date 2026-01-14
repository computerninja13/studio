// This file dynamically imports flows for their side effects during development.
// Using dynamic imports prevents the flow's server-side code (like API clients)
// from being incorrectly bundled into the client-side application, which can
// cause build failures.
import('./flows/send-email-flow');
