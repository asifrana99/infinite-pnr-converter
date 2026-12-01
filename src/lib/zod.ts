import { z } from "zod";

/**
 * Zod configured for our CSP: by default Zod probes `new Function()` to enable a faster JIT path, which the
 * Content-Security-Policy (no 'unsafe-eval') blocks and Chrome reports as a policy issue. jitless avoids the probe.
 * Import `z` from here, not from "zod".
 */
z.config({ jitless: true });

export { z };
