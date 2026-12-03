'use strict';

// Refusals: Werkzeug's own error pages (their title "404 Not Found", their h1 the reason, their paragraph the
// explanation), the sign-in form a page that needs an account sends to, and no debugger shown to a visitor.

const { Then } = require('@cucumber/cucumber');
const { failure } = require('webship-js/tests/step-definitions/webship');
const h = require('./flask-support');

/**
 * The page the browser loaded last is Werkzeug's page of a status: its HTTP status, and its title "<status> <reason>"
 * with the reason in its h1.
 *
 * Example #1: Then the web app should answer 404 "Not Found"
 * Example #2: Then the web app should answer 403 "Forbidden"
 * Example #3: And the web app should answer 405 "Method Not Allowed"
 * Example #4: Then the web app should answer 400 "Bad Request"
 * Example #5: But the web app should answer 404 "Not Found"
 *
 */
Then(/^the web app should answer (\d{3}) "([^"]+)"$/, async function (status, reason) {
  const page = this.page;
  const loaded = this.flaskPage;
  const title = (await page.title().catch(() => '')).trim();
  const heading = (await page.locator('h1').first().innerText().catch(() => '')).trim();
  const ok = loaded && String(loaded.status) === status && h.normal(title) === h.normal(`${status} ${reason}`) && h.normal(heading) === h.normal(reason);
  if (ok) return;
  throw failure(page, `Expected the web app to answer ${status} "${reason}", but ${loaded ? `it answered ${loaded.status}` : 'no page was loaded'}, titled "${title}"${heading ? `, its heading "${heading}"` : ''}.`, {
    hint: 'Werkzeug\'s page of a refusal is titled "<status> <reason>": open the address first (When I go to "…").',
  });
});

/**
 * The error page explains itself with a text (its paragraph: "Post id 999 doesn't exist.", or Werkzeug's own
 * wording), as a part of it, letter case aside.
 *
 * Example #1: Then the web app should explain "Post id 999 doesn't exist."
 * Example #2: And the web app should explain "The requested URL was not found on the server."
 * Example #3: Then the web app should explain "The method is not allowed for the requested URL."
 * Example #4: And the web app should explain "You don't have the permission to access the requested resource."
 * Example #5: But the web app should explain "Post id 1 doesn't exist."
 *
 */
Then(/^the web app should explain "([^"]*)"$/, async function (text) {
  const said = await this.page.locator('p').allInnerTexts().catch(() => []);
  if (said.some((p) => h.normal(p).includes(h.normal(text)))) return;
  throw failure(this.page, `Expected the web app to explain "${text}", but its page does not.`, {
    found: said.length ? said.map((p) => `"${h.excerpt(p, 160)}"`).join(', ') : 'no paragraph',
    hint: 'The explanation is the error page\'s paragraph: name a part of it.',
  });
});

/**
 * The page the browser loaded last is the app's sign-in form: a page that needs an account sent it there.
 *
 * Example #1: Then the web app should send me to its sign-in form
 * Example #2: Then the web app should send us to its sign-in form
 * Example #3: And the web app should send me to its sign-in form
 * Example #4: But the web app should send me to its sign-in form
 * Example #5: * the web app should send us to its sign-in form
 *
 */
Then(/^the web app should send (?:me|us) to its sign-in form$/, async function () {
  const own = h.settings(this);
  const here = new URL(this.page.url()).pathname;
  const there = new URL(h.absolute(this, own.signIn)).pathname;
  const form = await h.field(this.page, own.fields.password).count();
  if (here === there && form) return;
  throw failure(this.page, `Expected the web app to send the browser to its sign-in form (${there}), but it is at ${here}.`, {
    hint: 'Only a page that needs an account sends there; signed in, it opens. The address is worldParameters.flask.signIn.',
  });
});

/**
 * The page shows no debugger: none of Werkzeug's interactive debugger, its traceback or its console, which a visitor
 * must never get (the app run with debug on).
 *
 * Example #1: Then the web app should show no debugger
 * Example #2: And the web app should show no debugger
 * Example #3: But the web app should show no debugger
 * Example #4: Then the web app should show no debugger
 * Example #5: * the web app should show no debugger
 *
 */
Then(/^the web app should show no debugger$/, async function () {
  const html = await this.page.content().catch(() => '');
  const signs = ['__debugger__', 'Werkzeug Debugger', 'Traceback <em>(most recent call last)</em>', 'class="debugger"'].filter((s) => html.includes(s));
  if (!signs.length) return;
  throw failure(this.page, 'Expected the web app to show no debugger, but its page is Werkzeug\'s debugger.', {
    found: signs.join(', '),
    hint: 'The app runs with debug on (FLASK_DEBUG, app.run(debug=True)): a visitor can run code on the server. Serve it with debug off.',
  });
});
