// A warm Wasm engine can hide the stack overflow in LLVM's generated switch.
// Run the real emitter command first, with the browser's default stack.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url = process.argv[2];
if (!url) throw Error('usage: node tests/llvm_worker_test.mjs SITE_URL');
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(url, {waitUntil: 'domcontentloaded'});
  const result = await page.evaluate(async () => {
    const {loadCompiler, hash} = await import('./wasi_runtime.mjs');
    const {loadLLVM} = await import('./llvm_package.mjs');
    const {CompilePool} = await import('./compile_pool.mjs');
    const compiler = await loadCompiler('compiler/', {inputProfile: 'none'});
    const {manifest, layers} = await loadLLVM(compiler, {shared: crossOriginIsolated});
    const task = manifest.commands.find(row => row.source.endsWith('/WebAssemblyMCCodeEmitter.cpp'));
    if (!task) throw Error('No WebAssembly instruction encoder in the LLVM manifest');
    const worker = new Worker('./compile_worker.mjs', {type: 'module'});
    const {port1, port2} = new MessageChannel();
    const pool = new CompilePool([port1]);
    let timer;
    const failure = new Promise((_, reject) => {
      worker.onerror = event => reject(Error(event.message));
      timer = setTimeout(() => reject(Error('LLVM compile timed out')), 120000);
    });
    try {
      worker.postMessage({port: port2}, [port2]);
      await Promise.race([pool.initialize(compiler.module, layers), failure]);
      const {bytes} = await Promise.race([pool.invoke(task), failure]);
      return {source: task.source, actual: await hash(bytes), expected: task.sha256};
    } finally {
      clearTimeout(timer);
      pool.close();
      worker.terminate();
    }
  });
  assert.equal(result.actual, result.expected, result.source);
  console.log(browser.version(), result.source, result.actual);
} finally {
  await browser.close();
}
