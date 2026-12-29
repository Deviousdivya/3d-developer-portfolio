import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Local dev: serve /api/contact through Vite so the contact form works with `npm run dev`
// (on Vercel the same file in /api runs as a serverless function). Reads RESEND_API_KEY from .env.local.
function contactApi(env) {
  return {
    name: "contact-api",
    configureServer(server) {
      server.middlewares.use("/api/contact", async (req, res) => {
        Object.assign(process.env, env);
        let raw = "";
        for await (const chunk of req) raw += chunk;
        try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
        const shim = {
          setHeader: (k, v) => res.setHeader(k, v),
          status(code) { res.statusCode = code; return shim; },
          json(obj) { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); return shim; },
        };
        try {
          const mod = await server.ssrLoadModule("/api/contact.js");
          await mod.default(req, shim);
        } catch (e) {
          shim.status(500).json({ error: "Contact endpoint failed to start." });
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), contactApi(env)],
    build: {
      // split the big libraries so the page code loads first and the libraries cache independently
      rollupOptions: {
        output: {
          manualChunks(id) {
            const marker = "node_modules/";
            const at = id.lastIndexOf(marker);
            if (at < 0) return;
            // package name, e.g. "three" or "@react-three/fiber"
            const parts = id.slice(at + marker.length).split("/");
            const pkg = parts[0].startsWith("@") ? parts[0] + "/" + parts[1] : parts[0];
            // the 3D stack (three.js + react-three-fiber and its helpers) is only needed by the scene
            if (["three", "@react-three/fiber", "react-reconciler", "its-fine", "zustand", "suspend-react", "react-use-measure", "debounce", "use-sync-external-store"].includes(pkg)) return "three";
            if (["postprocessing", "@react-three/postprocessing"].includes(pkg)) return "postfx";
            if (["react", "react-dom", "scheduler"].includes(pkg)) return "react";
            if (["motion", "motion-dom", "motion-utils", "framer-motion"].includes(pkg)) return "motion";
          },
        },
      },
    },
  };
});
