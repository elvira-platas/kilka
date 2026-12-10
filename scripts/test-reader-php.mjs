/** Run the existing PHP regressions in a disposable WordPress installation. */
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { runCLI } from '@wp-playground/cli';

const wordpress = process.env.KILKA_TEST_WP || '7.1.5';
const php = process.env.KILKA_TEST_PHP || '8.4';
assert.match(wordpress, /^\d+\.\d+(?:\.\d+)?$/, 'Use an exact WordPress release number.');
const site = await runCLI({
  command: 'server',
  // A bare version can resolve to a newer patch; the archive URL pins the release.
  wp: `https://wordpress.org/wordpress-${wordpress}.zip`,
  php,
  port: 0,
  workers: 1,
  verbosity: 'quiet',
  'mount-before-install': [
    {
      hostPath: fileURLToPath(new URL('../plugins/kilka-reader/', import.meta.url)),
      vfsPath: '/wordpress/wp-content/plugins/kilka-reader',
    },
    {
      hostPath: fileURLToPath(new URL('./', import.meta.url)),
      vfsPath: '/kilka-tests',
    },
  ],
  blueprint: {
    steps: [
      {
        step: 'defineWpConfigConsts',
        consts: { DISABLE_WP_CRON: true, AUTOMATIC_UPDATER_DISABLED: true },
      },
      { step: 'activatePlugin', pluginPath: 'kilka-reader/kilka-reader.php' },
    ],
  },
});

async function runPHP(code) {
  const result = await site.playground.run({
    code: "<?php require '/wordpress/wp-load.php'; wp_set_current_user(1); " + code,
  });
  assert.equal(result.exitCode, 0, result.errors || result.text);
  assert.ok(result.httpStatusCode < 400, result.errors || result.text);
  if (result.errors) process.stderr.write(result.errors);
  return result.text;
}

try {
  const versions = JSON.parse(await runPHP('echo json_encode(array("wp" => $wp_version, "php" => PHP_VERSION));'));
  assert.equal(versions.wp, wordpress, 'Playground must run the requested WordPress version.');
  assert.ok(versions.php.startsWith(php + '.'), 'Playground must run the requested PHP version.');
  console.log(`Reader regressions: WordPress ${versions.wp}, PHP ${versions.php} (Playground/SQLite)`);

  for (const name of ['docx', 'txt', 'settings']) {
    const output = await runPHP(`require '/kilka-tests/test-reader-${name}.php';`);
    // A successful exit alone is insufficient: WordPress can stop with wp_die().
    assert.match(output, /^PASS /m, `The ${name} regression did not complete: ${output}`);
    process.stdout.write(output);
  }
} finally {
  await site[Symbol.asyncDispose]();
}
