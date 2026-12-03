'use strict';

// Accounts: registering and signing in and out through the app's own forms, what it says in its flash messages, and
// who it says is signed in. Each form's answer is a new page, waited for before anything is read.

const { Given, When, Then } = require('@cucumber/cucumber');
const { failure, gotoUrl } = require('webship-js/tests/step-definitions/webship');
const h = require('./flask-support');

/**
 * The app has an account of the users registry (`worldParameters.users`): registered through its register form when
 * it is not there yet. An answer that says the name is taken counts as there.
 *
 * Example #1: Given the web app has the account "tester"
 * Example #2: And the web app has the account "other"
 * Example #3: Given the web app has the account "editor"
 * Example #4: And the web app has the account "tester"
 * Example #5: * the web app has the account "admin"
 *
 */
Given(/^the web app has the account "([^"]+)"$/, async function (handle) {
  const said = await h.register(this, handle);
  const own = h.settings(this);
  const onForm = new URL(this.page.url()).pathname === new URL(h.absolute(this, own.register)).pathname;
  if (onForm && !said.some((s) => /already|taken|exists/i.test(s))) {
    throw failure(this.page, `The web app did not register "${handle}": it says ${said.length ? `"${said.join('", "')}"` : 'nothing'}.`, {
      hint: 'Check the account\'s user name and password in worldParameters.users, and the register form\'s labels in worldParameters.flask.fields.',
    });
  }
});

/**
 * Register an account of the users registry through the app's register form, and wait for its answer (the sign-in
 * form, or the register form again with a flash message).
 *
 * Example #1: When I register on the web app as "tester"
 * Example #2: When we register on the web app as "other"
 * Example #3: And I register on the web app as "tester"
 * Example #4: Given I register on the web app as "editor"
 * Example #5: And we register on the web app as "admin"
 *
 */
When(/^(?:I|we) register on the web app as "([^"]+)"$/, async function (handle) {
  await h.register(this, handle);
});

/**
 * Sign an account of the users registry in through the app's sign-in form, after signing out whoever is signed in
 * (the session's cookies cleared). Waits for the app's answer; a refusal says the app's flash message.
 *
 * Example #1: Given I am signed in to the web app as "tester"
 * Example #2: Given we are signed in to the web app as "other"
 * Example #3: And I am signed in to the web app as "tester"
 * Example #4: Given I am signed in to the web app as "editor"
 * Example #5: And we are signed in to the web app as "admin"
 *
 */
Given(/^(?:I am|we are) signed in to the web app as "([^"]+)"$/, async function (handle) {
  await h.signIn(this, handle);
});

/**
 * Sign in through the app's sign-in form with a user name and a password the scenario gives (a wrong one, to see the
 * refusal): the form sent, its answer waited for, nothing checked.
 *
 * Example #1: When I try to sign in to the web app as "webship-tester" with the password "not-the-password"
 * Example #2: When we try to sign in to the web app as "nobody-here" with the password "whatever"
 * Example #3: And I try to sign in to the web app as "webship-tester" with the password "wrong"
 * Example #4: Given I try to sign in to the web app as "someone" with the password "x"
 * Example #5: And we try to sign in to the web app as "webship-other" with the password "wrong"
 *
 */
When(/^(?:I|we) try to sign in to the web app as "([^"]+)" with the password "([^"]*)"$/, async function (username, password) {
  const own = h.settings(this);
  const page = this.page;
  await gotoUrl(page, h.absolute(this, own.signIn));
  await h.field(page, own.fields.username).fill(username);
  await h.field(page, own.fields.password).fill(password);
  await h.sendAndWait(page, page.locator('form input[type=submit], form button[type=submit]').first());
});

/**
 * Sign out through the app's own link ("Log Out"), and wait for the page it leads to.
 *
 * Example #1: When I sign out of the web app
 * Example #2: When we sign out of the web app
 * Example #3: And I sign out of the web app
 * Example #4: Then I sign out of the web app
 * Example #5: And we sign out of the web app
 *
 */
When(/^(?:I|we) sign out of the web app$/, async function () {
  const own = h.settings(this);
  const link = this.page.getByRole('link', { name: own.signOut, exact: true });
  if (!(await link.count())) {
    throw failure(this.page, `The page has no "${own.signOut}" link: no account is signed in.`, { hint: 'Sign in first: Given I am signed in to the web app as "…"' });
  }
  await h.sendAndWait(this.page, link.first());
});

/**
 * The app's flash message says a text, as a whole (letter case and white space aside), among the messages the page
 * shows.
 *
 * Example #1: Then the web app should say "Incorrect password."
 * Example #2: Then the web app should say "Incorrect username."
 * Example #3: And the web app should say "User webship-tester is already registered."
 * Example #4: Then the web app should say "Title is required."
 * Example #5: But the web app should say "Incorrect password."
 *
 */
Then(/^the web app should say "([^"]*)"$/, async function (text) {
  const said = await h.flashes(this);
  if (said.some((s) => h.normal(s) === h.normal(text))) return;
  throw failure(this.page, `Expected the web app to say "${text}", but ${said.length ? 'it says something else' : 'it shows no flash message'}.`, {
    found: said.length ? said.map((s) => `"${s}"`).join(', ') : undefined,
    hint: `A flash message is read from ${h.settings(this).flash} (worldParameters.flask.flash), as a whole.`,
  });
});

/**
 * The page says who is signed in: the account's user name and the sign-out link (or that none is: the sign-out link
 * is not there).
 *
 * Example #1: Then I should be signed in to the web app as "tester"
 * Example #2: Then we should be signed in to the web app as "other"
 * Example #3: And I should be signed in to the web app as "tester"
 * Example #4: Then I should not be signed in to the web app
 * Example #5: And we should not be signed in to the web app
 *
 */
Then(/^(?:I|we) should (?:be signed in to the web app as "([^"]+)"|not be signed in to the web app)$/, async function (handle) {
  const own = h.settings(this);
  const page = this.page;
  const out = await page.getByRole('link', { name: own.signOut, exact: true }).count();
  if (!handle) {
    if (!out) return;
    throw failure(page, `Expected no account to be signed in to the web app, but the page has its "${own.signOut}" link.`, { hint: 'Sign out first: When I sign out of the web app' });
  }
  const who = h.user(this, handle);
  const named = await page.getByText(who.username, { exact: true }).count();
  if (out && named) return;
  throw failure(page, `Expected "${handle}" (${who.username}) to be signed in to the web app, but ${out ? 'the page does not show the name' : `the page has no "${own.signOut}" link`}.`, {
    hint: 'Sign in first: Given I am signed in to the web app as "…"',
  });
});
