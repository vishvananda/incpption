// Use the system OpenGL renderer under Xvfb when headless SwiftShader stalls.
const {chromium} = require('playwright');

exports.launch = () => {
  const systemGL = process.env.GAME_TEST_SYSTEM_GL === '1';
  const options = systemGL
    ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl', '--disable-vulkan']
    : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'];
  return chromium.launch({headless: !systemGL, args: ['--no-sandbox', ...options, '--site-per-process']});
};
