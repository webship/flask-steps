// A feature file, a scenario (file:line), a folder or a rerun file named on
// the command line of cucumber-js runs alone: `npx cucumber-js
// tests/features/app.feature`. cucumber-js 12 adds the paths of the
// command line to the `paths` of this file instead of using them alone, so
// `paths` is left empty when the command line names any, as in webship-js.
const OPTIONS_WITH_A_VALUE = new Set([
  '-c', '--config', '-f', '--format', '--format-options', '--i18n-keywords',
  '-i', '--import', '-l', '--loader', '--language', '--name', '--order',
  '-p', '--profile', '--parallel', '--plugin', '--plugin-options',
  '-r', '--require', '--require-module', '--retry', '--retry-tag-filter',
  '--shard', '-t', '--tags', '--world-parameters',
]);

function commandLinePaths() {
  // Only when cucumber-js itself runs, not when another script reads this file.
  if (!/cucumber(-js|\.js)?$/.test(String(process.argv[1] || ''))) return [];
  const args = process.argv.slice(2);
  const paths = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i].startsWith('-')) {
      if (OPTIONS_WITH_A_VALUE.has(args[i])) i += 1;
    } else {
      paths.push(args[i]);
    }
  }
  return paths;
}

// The demo of this repository's own suite, made from nothing by .github/scripts/build-demo.sh <line>: the official
// tutorial app (Flaskr) from pallets/flask at the line's tag, with this pack's demo/ (its JSON blueprint), served by
// gunicorn. LINE picks the line (3.1.3 by default, the latest; or 2.3.3, the last of 2):
//   3.1.3   http://127.0.0.1:8700
//   2.3.3   http://127.0.0.1:8701
// LAUNCH_URL points the suite at another app (the one the Webship Workspace's plugin builds).
const line = process.env.LINE === '2.3.3' ? '2.3.3' : '3.1.3';
const launchUrl = process.env.LAUNCH_URL || `http://127.0.0.1:${line === '2.3.3' ? 8701 : 8700}`;

// The default lane: no work in progress, no assertion that must fail (tests/check-must-fail.js runs them), and the
// scenarios of the line only (@line-3, @line-2: what one line does its own way).
const lane = ['not @wip', 'not @must-fail', line === '2.3.3' ? 'not @line-3' : 'not @line-2'].join(' and ');

// The errors the browser logs that the suite lets through, by their status and address; any other fails the
// scenario. A page loaded with a 4xx logs it as an error ("Failed to load resource: …"): the suite's refusal scenarios
// load these on purpose, and each checks the refusal itself.
const IGNORED = [
  // The tutorial app has no favicon: the browser asks for it on a first load.
  '^Failed to load resource: the server responded with a status of 404 \\([^)]*\\) @ [^ ]+/favicon\\.ico$',
  // An address the app has no page for, and a post that is not there.
  '^Failed to load resource: the server responded with a status of 404 \\([^)]*\\) @ [^ ]+/(?:webship-no-such-page|999/update)$',
  // A post's delete opened as a page (GET): 405.
  '^Failed to load resource: the server responded with a status of 405 \\([^)]*\\) @ [^ ]+/\\d+/delete$',
];

module.exports = {
  default: {
    // The step timeout is webship-js's (45 s, set when it loads): WEBSHIP_STEP_TIMEOUT=<milliseconds> changes it; a `timeout` key here is ignored.
    requireModule: ['tsx/cjs'],
    require: [
      'node_modules/webship-js/tests/step-definitions/**/*.js',          // Webship-js core step definitions (auto HTML report on exit; disable: WEBSHIP_REPORT_DISABLE=1).
      'tests/step-definitions/**/*.js',                                  // The step definitions of this pack.
    ],
    // FEATURES=tests/features/a.feature,tests/features/b.feature runs a subset too.
    paths: process.env.FEATURES ? process.env.FEATURES.split(',') : (commandLinePaths().length ? [] : ['tests/features/**/*.feature']),
    // CUCUMBER_TAGS=@critical runs another lane.
    tags: process.env.CUCUMBER_TAGS || lane,
    format: [
      '@cucumber/pretty-formatter',
      // REPORT_NAME=must-fail keeps the report of another run (tests/check-must-fail.js) apart.
      `json:tests/reports/${process.env.REPORT_NAME || 'cucumber_report'}.json`,
    ],
    formatOptions: {
      // Colours follow the terminal (GitHub Actions counts as one); FORCE_COLOR=1
      // or FORCE_COLOR=0 sets them. cucumber-js 12 deprecated `colorsEnabled`.
      theme: {
        'feature keyword': ['bold', 'blue'],
        'feature name': ['blue', 'underline'],
        'feature description': ['blueBright'],
        'scenario keyword': ['bold', 'magenta'],
        'scenario name': ['magenta', 'underline'],
        'step keyword': ['bold', 'green'],
        'step text': ['greenBright', 'italic'],
      },
    },
    worldParameters: {
      launchUrl,
      // The accounts the scenarios name ("tester", "other"), from the environment: the demo starts with none, and the
      // suite registers them itself (Given the web app has the account "…").
      users: {
        tester: { username: process.env.FLASK_TESTER_USERNAME || 'webship-tester', password: process.env.FLASK_TESTER_PASSWORD },
        other: { username: process.env.FLASK_OTHER_USERNAME || 'webship-other', password: process.env.FLASK_OTHER_PASSWORD },
      },
      // The settings of this pack (the README lists them): the tutorial app's own, as by default.
      flask: {
        signIn: '/auth/login',
        register: '/auth/register',
      },
      // Video of the browser: 'off', 'on', 'on-failure' or 'tag' (scenarios tagged @video; @no-video opts out).
      video: { mode: process.env.WEBSHIP_VIDEO || 'off', dir: './videos', size: { width: 1280, height: 720 }, filenamePattern: '{datetime}.{feature_file}.{scenario}.{status}.{ext}' },
      // JavaScript errors the page raises: 'warn' reports them, 'fail' fails the scenario, 'off' ignores them;
      // @js-fail, @js-warn and @js-off per scenario. This pack's own suite fails on any browser error but the refusals
      // its scenarios load on purpose (IGNORED, above).
      javascript: {
        mode: process.env.WEBSHIP_JS_ERROR_MODE || 'fail',
        levels: ['error'],
        ignore: IGNORED.join('|'),
        beforeScenario: false,
        afterScenario: true,
      },
      // The waits webship-js adds around each page, scenario and step (milliseconds). The steps of this pack wait on
      // the app itself (the page that answers a form).
      minWaitTime: {
        page: 0,
        before_scenario: 0,
        after_scenario: 0,
        before_step: 0,
        after_step: 0,
      },
      selectors: {
        css: {},
        xpath: {},
        filesPath: './tests/selectors/',
        files: [],
        offset: 60,
        breakpoints: {
          xs:   { width: 375,  height: 667  },
          sm:   { width: 576,  height: 800  },
          md:   { width: 768,  height: 1024 },
          lg:   { width: 992,  height: 768  },
          xl:   { width: 1200, height: 900, default: true },
          xxl:  { width: 1400, height: 900  },
          xxxl: { width: 1920, height: 1080 },
        },
      },
      screenshot: {
        dir: './screenshots',
        purge: false,
        onFailed: true,
        onEveryStep: false,
        alwaysFullscreen: false,
        failedPrefix: 'failed_',
        filenamePattern: '{datetime}.{feature_file}.feature_{step_line}.{ext}',
        filenamePatternFailed: '{failed_prefix}{datetime}.{feature_file}.feature_{step_line}.{ext}',
        infoTypes: '',
      },
    },
  },
};
