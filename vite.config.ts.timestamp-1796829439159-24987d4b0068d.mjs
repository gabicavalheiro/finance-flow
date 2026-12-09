// vite.config.ts
import { defineConfig } from "file:///sessions/rcw-01audbko5aexnffxxii1d37w/mnt/finance-flow/node_modules/vite/dist/node/index.js";
import react from "file:///sessions/rcw-01audbko5aexnffxxii1d37w/mnt/finance-flow/node_modules/@vitejs/plugin-react-swc/index.js";
import path from "path";
var __vite_injected_original_dirname = "/sessions/rcw-01audbko5aexnffxxii1d37w/mnt/finance-flow";
var vite_config_default = defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false
    }
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__vite_injected_original_dirname, "./src")
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core"
    ]
  },
  build: {
    // Capacitor precisa de caminhos relativos no build
    // "base: '/'" funciona pra web; pra app nativo, usar './'
    // A variável VITE_TARGET controla isso
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        // Separa bibliotecas pesadas do código do app: o navegador faz cache delas
        // e elas não precisam ser baixadas de novo a cada deploy.
        manualChunks(id) {
          if (!id.includes("node_modules")) return void 0;
          if (/node_modules\/(@firebase|firebase)\//.test(id)) return "vendor-firebase";
          if (/node_modules\/framer-motion\//.test(id)) return "vendor-motion";
          if (/node_modules\/@radix-ui\//.test(id)) return "vendor-radix";
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return "vendor-react";
          return void 0;
        }
      }
    }
  },
  // base relativo para o app nativo funcionar com file:// protocol
  base: process.env.VITE_TARGET === "mobile" ? "./" : "/"
}));
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvc2Vzc2lvbnMvcmN3LTAxYXVkYmtvNWFleG5mZnh4aWkxZDM3dy9tbnQvZmluYW5jZS1mbG93XCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvc2Vzc2lvbnMvcmN3LTAxYXVkYmtvNWFleG5mZnh4aWkxZDM3dy9tbnQvZmluYW5jZS1mbG93L3ZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9zZXNzaW9ucy9yY3ctMDFhdWRia281YWV4bmZmeHhpaTFkMzd3L21udC9maW5hbmNlLWZsb3cvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcgfSBmcm9tIFwidml0ZVwiO1xuaW1wb3J0IHJlYWN0IGZyb20gXCJAdml0ZWpzL3BsdWdpbi1yZWFjdC1zd2NcIjtcbmltcG9ydCBwYXRoIGZyb20gXCJwYXRoXCI7XG5cbmV4cG9ydCBkZWZhdWx0IGRlZmluZUNvbmZpZygoKSA9PiAoe1xuICBzZXJ2ZXI6IHtcbiAgICBob3N0OiBcIjo6XCIsXG4gICAgcG9ydDogODA4MCxcbiAgICBobXI6IHtcbiAgICAgIG92ZXJsYXk6IGZhbHNlLFxuICAgIH0sXG4gIH0sXG4gIHBsdWdpbnM6IFtyZWFjdCgpXSxcbiAgcmVzb2x2ZToge1xuICAgIGFsaWFzOiB7XG4gICAgICBcIkBcIjogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgXCIuL3NyY1wiKSxcbiAgICB9LFxuICAgIGRlZHVwZTogW1xuICAgICAgXCJyZWFjdFwiLFxuICAgICAgXCJyZWFjdC1kb21cIixcbiAgICAgIFwicmVhY3QvanN4LXJ1bnRpbWVcIixcbiAgICAgIFwicmVhY3QvanN4LWRldi1ydW50aW1lXCIsXG4gICAgICBcIkB0YW5zdGFjay9yZWFjdC1xdWVyeVwiLFxuICAgICAgXCJAdGFuc3RhY2svcXVlcnktY29yZVwiLFxuICAgIF0sXG4gIH0sXG4gIGJ1aWxkOiB7XG4gICAgLy8gQ2FwYWNpdG9yIHByZWNpc2EgZGUgY2FtaW5ob3MgcmVsYXRpdm9zIG5vIGJ1aWxkXG4gICAgLy8gXCJiYXNlOiAnLydcIiBmdW5jaW9uYSBwcmEgd2ViOyBwcmEgYXBwIG5hdGl2bywgdXNhciAnLi8nXG4gICAgLy8gQSB2YXJpXHUwMEUxdmVsIFZJVEVfVEFSR0VUIGNvbnRyb2xhIGlzc29cbiAgICBvdXREaXI6IFwiZGlzdFwiLFxuICAgIGVtcHR5T3V0RGlyOiB0cnVlLFxuICAgIHJvbGx1cE9wdGlvbnM6IHtcbiAgICAgIG91dHB1dDoge1xuICAgICAgICAvLyBTZXBhcmEgYmlibGlvdGVjYXMgcGVzYWRhcyBkbyBjXHUwMEYzZGlnbyBkbyBhcHA6IG8gbmF2ZWdhZG9yIGZheiBjYWNoZSBkZWxhc1xuICAgICAgICAvLyBlIGVsYXMgblx1MDBFM28gcHJlY2lzYW0gc2VyIGJhaXhhZGFzIGRlIG5vdm8gYSBjYWRhIGRlcGxveS5cbiAgICAgICAgbWFudWFsQ2h1bmtzKGlkKSB7XG4gICAgICAgICAgaWYgKCFpZC5pbmNsdWRlcyhcIm5vZGVfbW9kdWxlc1wiKSkgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgICAgICBpZiAoL25vZGVfbW9kdWxlc1xcLyhAZmlyZWJhc2V8ZmlyZWJhc2UpXFwvLy50ZXN0KGlkKSkgcmV0dXJuIFwidmVuZG9yLWZpcmViYXNlXCI7XG4gICAgICAgICAgaWYgKC9ub2RlX21vZHVsZXNcXC9mcmFtZXItbW90aW9uXFwvLy50ZXN0KGlkKSkgcmV0dXJuIFwidmVuZG9yLW1vdGlvblwiO1xuICAgICAgICAgIGlmICgvbm9kZV9tb2R1bGVzXFwvQHJhZGl4LXVpXFwvLy50ZXN0KGlkKSkgcmV0dXJuIFwidmVuZG9yLXJhZGl4XCI7XG4gICAgICAgICAgaWYgKC9ub2RlX21vZHVsZXNcXC8ocmVhY3R8cmVhY3QtZG9tfHJlYWN0LXJvdXRlcnxyZWFjdC1yb3V0ZXItZG9tfHNjaGVkdWxlcilcXC8vLnRlc3QoaWQpKSByZXR1cm4gXCJ2ZW5kb3ItcmVhY3RcIjtcbiAgICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgICB9LFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuICAvLyBiYXNlIHJlbGF0aXZvIHBhcmEgbyBhcHAgbmF0aXZvIGZ1bmNpb25hciBjb20gZmlsZTovLyBwcm90b2NvbFxuICBiYXNlOiBwcm9jZXNzLmVudi5WSVRFX1RBUkdFVCA9PT0gXCJtb2JpbGVcIiA/IFwiLi9cIiA6IFwiL1wiLFxufSkpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUF1VixTQUFTLG9CQUFvQjtBQUNwWCxPQUFPLFdBQVc7QUFDbEIsT0FBTyxVQUFVO0FBRmpCLElBQU0sbUNBQW1DO0FBSXpDLElBQU8sc0JBQVEsYUFBYSxPQUFPO0FBQUEsRUFDakMsUUFBUTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sS0FBSztBQUFBLE1BQ0gsU0FBUztBQUFBLElBQ1g7QUFBQSxFQUNGO0FBQUEsRUFDQSxTQUFTLENBQUMsTUFBTSxDQUFDO0FBQUEsRUFDakIsU0FBUztBQUFBLElBQ1AsT0FBTztBQUFBLE1BQ0wsS0FBSyxLQUFLLFFBQVEsa0NBQVcsT0FBTztBQUFBLElBQ3RDO0FBQUEsSUFDQSxRQUFRO0FBQUEsTUFDTjtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQSxFQUNBLE9BQU87QUFBQTtBQUFBO0FBQUE7QUFBQSxJQUlMLFFBQVE7QUFBQSxJQUNSLGFBQWE7QUFBQSxJQUNiLGVBQWU7QUFBQSxNQUNiLFFBQVE7QUFBQTtBQUFBO0FBQUEsUUFHTixhQUFhLElBQUk7QUFDZixjQUFJLENBQUMsR0FBRyxTQUFTLGNBQWMsRUFBRyxRQUFPO0FBQ3pDLGNBQUksdUNBQXVDLEtBQUssRUFBRSxFQUFHLFFBQU87QUFDNUQsY0FBSSxnQ0FBZ0MsS0FBSyxFQUFFLEVBQUcsUUFBTztBQUNyRCxjQUFJLDRCQUE0QixLQUFLLEVBQUUsRUFBRyxRQUFPO0FBQ2pELGNBQUksNEVBQTRFLEtBQUssRUFBRSxFQUFHLFFBQU87QUFDakcsaUJBQU87QUFBQSxRQUNUO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUE7QUFBQSxFQUVBLE1BQU0sUUFBUSxJQUFJLGdCQUFnQixXQUFXLE9BQU87QUFDdEQsRUFBRTsiLAogICJuYW1lcyI6IFtdCn0K
