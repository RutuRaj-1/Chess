# Stockfish Engine Distribution Notice

- **Package:** `stockfish` v19.0.1 (npm)
- **Upstream Repository:** https://github.com/nmrugg/stockfish.js
- **Upstream Chess Engine:** https://github.com/official-stockfish/Stockfish
- **Build Flavor:** Lite Single-Threaded WebAssembly (`stockfish-19-lite-single.js` + `stockfish-19-lite-single.wasm`)
- **Embedded NNUE Network:** `nn-61e7af4bb97d.nnue`
- **Why Single-Threaded Lite:** Runs in any standard browser Web Worker without requiring Cross-Origin-Opener-Policy (COOP) or Cross-Origin-Embedder-Policy (COEP) headers, while keeping the WASM payload compact (~1.8 MB).
- **License:** GNU General Public License v3.0 (GPLv3). See `LICENSE.txt` in this directory. Complete C++ and Emscripten source code is available at https://github.com/nmrugg/stockfish.js.
